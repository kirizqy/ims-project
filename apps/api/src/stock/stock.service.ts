import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { Prisma, Status, StockTransactionType, UserRole } from "@prisma/client";
import { AuthUser } from "../auth/types/auth-user.type";
import { PrismaService } from "../prisma/prisma.service";
import { StockAdjustmentDto } from "./dto/stock-adjustment.dto";
import { StockMovementDto } from "./dto/stock-movement.dto";
import { StockTransactionQueryDto } from "./dto/stock-transaction-query.dto";

type StockTransactionClient = Prisma.TransactionClient;
type StockMovementType =
  | typeof StockTransactionType.IN
  | typeof StockTransactionType.OUT;

@Injectable()
export class StockService {
  constructor(private readonly prisma: PrismaService) {}

  stockIn(stockInDto: StockMovementDto, user: AuthUser) {
    return this.runStockMutation((tx) =>
      this.createStockMovement(
        tx,
        StockTransactionType.IN,
        stockInDto,
        user,
      ),
    );
  }

  stockOut(stockOutDto: StockMovementDto, user: AuthUser) {
    return this.runStockMutation((tx) =>
      this.createStockMovement(
        tx,
        StockTransactionType.OUT,
        stockOutDto,
        user,
      ),
    );
  }

  adjustment(stockAdjustmentDto: StockAdjustmentDto, user: AuthUser) {
    return this.runStockMutation(async (tx) => {
      const branchId = this.requireBranchId(user);
      const item = await this.findActiveItem(
        tx,
        stockAdjustmentDto.itemId,
        branchId,
      );
      const stockBefore = new Prisma.Decimal(item.currentStock);
      const stockAfter = new Prisma.Decimal(stockAdjustmentDto.newStock);
      const quantity = stockAfter.minus(stockBefore);
      const transactionCode = await this.generateTransactionCode(
        tx,
        StockTransactionType.ADJUSTMENT,
      );

      await tx.item.update({
        where: {
          id: item.id,
        },
        data: {
          currentStock: stockAfter,
        },
      });

      return tx.stockTransaction.create({
        data: {
          transactionCode,
          branchId,
          itemId: item.id,
          type: StockTransactionType.ADJUSTMENT,
          quantity,
          stockBefore,
          stockAfter,
          transactionDate: this.getTransactionDate(
            stockAdjustmentDto.transactionDate,
          ),
          notes: stockAdjustmentDto.notes ?? undefined,
          createdById: user.id,
        },
        include: this.transactionInclude(),
      });
    });
  }

  async findTransactions(query: StockTransactionQueryDto, user: AuthUser) {
    const page = query.page;
    const limit = query.limit;
    const where = this.buildTransactionWhere(query, user);

    const [data, total] = await this.prisma.$transaction([
      this.prisma.stockTransaction.findMany({
        where,
        include: this.transactionInclude(),
        orderBy: [
          {
            transactionDate: "desc",
          },
          {
            createdAt: "desc",
          },
        ],
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.prisma.stockTransaction.count({
        where,
      }),
    ]);

    return {
      data,
      meta: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  private async createStockMovement(
    tx: StockTransactionClient,
    type: StockMovementType,
    stockMovementDto: StockMovementDto,
    user: AuthUser,
  ) {
    const branchId = this.requireBranchId(user);
    const item = await this.findActiveItem(
      tx,
      stockMovementDto.itemId,
      branchId,
    );
    const quantity = new Prisma.Decimal(stockMovementDto.quantity);
    const stockBefore = new Prisma.Decimal(item.currentStock);

    if (type === StockTransactionType.OUT && stockBefore.lt(quantity)) {
      throw new BadRequestException("Insufficient stock");
    }

    const stockAfter =
      type === StockTransactionType.IN
        ? stockBefore.plus(quantity)
        : stockBefore.minus(quantity);
    const transactionCode = await this.generateTransactionCode(tx, type);

    await tx.item.update({
      where: {
        id: item.id,
      },
      data: {
        currentStock: stockAfter,
      },
    });

    return tx.stockTransaction.create({
      data: {
        transactionCode,
        branchId,
        itemId: item.id,
        type,
        quantity,
        stockBefore,
        stockAfter,
        transactionDate: this.getTransactionDate(
          stockMovementDto.transactionDate,
        ),
        sourceOrDestination: stockMovementDto.sourceOrDestination ?? undefined,
        notes: stockMovementDto.notes ?? undefined,
        createdById: user.id,
      },
      include: this.transactionInclude(),
    });
  }

  private async findActiveItem(
    tx: StockTransactionClient,
    itemId: string,
    branchId: string,
  ) {
    const item = await tx.item.findFirst({
      where: {
        id: itemId,
        branchId,
      },
      select: {
        id: true,
        branchId: true,
        currentStock: true,
        status: true,
      },
    });

    if (!item) {
      throw new NotFoundException(`Item ${itemId} not found`);
    }

    if (item.status !== Status.ACTIVE) {
      throw new BadRequestException("Item is inactive");
    }

    return item;
  }

  private async generateTransactionCode(
    tx: StockTransactionClient,
    type: StockTransactionType,
  ) {
    const prefix = this.getTransactionCodePrefix(type);
    const datePart = this.formatDate(new Date());
    const codePrefix = `${prefix}-${datePart}-`;
    const lastTransaction = await tx.stockTransaction.findFirst({
      where: {
        transactionCode: {
          startsWith: codePrefix,
        },
      },
      orderBy: {
        transactionCode: "desc",
      },
      select: {
        transactionCode: true,
      },
    });
    const nextSequence = lastTransaction
      ? Number(lastTransaction.transactionCode.slice(-4)) + 1
      : 1;

    return `${codePrefix}${nextSequence.toString().padStart(4, "0")}`;
  }

  private getTransactionCodePrefix(type: StockTransactionType) {
    const prefixByType: Record<StockTransactionType, string> = {
      [StockTransactionType.IN]: "IN",
      [StockTransactionType.OUT]: "OUT",
      [StockTransactionType.ADJUSTMENT]: "ADJ",
    };

    return prefixByType[type];
  }

  private formatDate(date: Date) {
    const year = date.getFullYear();
    const month = (date.getMonth() + 1).toString().padStart(2, "0");
    const day = date.getDate().toString().padStart(2, "0");

    return `${year}${month}${day}`;
  }

  private getTransactionDate(transactionDate?: string) {
    return transactionDate ? new Date(transactionDate) : new Date();
  }

  private buildTransactionWhere(
    query: StockTransactionQueryDto,
    user: AuthUser,
  ): Prisma.StockTransactionWhereInput {
    const where: Prisma.StockTransactionWhereInput = {
      ...this.branchWhere(user, query.branchId),
    };

    if (query.search) {
      where.OR = [
        {
          transactionCode: {
            contains: query.search,
            mode: "insensitive",
          },
        },
        {
          item: {
            name: {
              contains: query.search,
              mode: "insensitive",
            },
          },
        },
      ];
    }

    if (query.itemId) {
      where.itemId = query.itemId;
    }

    if (query.type) {
      where.type = query.type;
    }

    if (query.dateFrom || query.dateTo) {
      where.transactionDate = {
        gte: query.dateFrom ? new Date(query.dateFrom) : undefined,
        lte: query.dateTo ? new Date(query.dateTo) : undefined,
      };
    }

    return where;
  }

  private branchWhere(
    user: AuthUser,
    requestedBranchId?: string,
  ): Prisma.StockTransactionWhereInput {
    if (user.role === UserRole.PUSAT) {
      return requestedBranchId ? { branchId: requestedBranchId } : {};
    }

    return {
      branchId: this.requireBranchId(user),
    };
  }

  private transactionInclude() {
    return {
      item: {
        include: {
          branch: true,
          category: true,
          supplier: true,
        },
      },
      branch: true,
      createdBy: {
        select: {
          id: true,
          name: true,
          email: true,
          role: true,
          status: true,
          branchId: true,
          createdAt: true,
          updatedAt: true,
        },
      },
    } satisfies Prisma.StockTransactionInclude;
  }

  private async runStockMutation<T>(
    operation: (tx: StockTransactionClient) => Promise<T>,
  ) {
    const maxAttempts = 3;

    for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
      try {
        return await this.prisma.$transaction(operation, {
          isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
        });
      } catch (error) {
        if (attempt < maxAttempts && this.shouldRetryTransaction(error)) {
          continue;
        }

        throw error;
      }
    }

    throw new BadRequestException("Unable to create stock transaction");
  }

  private shouldRetryTransaction(error: unknown) {
    return (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      (error.code === "P2002" || error.code === "P2034")
    );
  }

  private requireBranchId(user: AuthUser) {
    if (!user.branchId) {
      throw new NotFoundException("User branch not found");
    }

    return user.branchId;
  }
}
