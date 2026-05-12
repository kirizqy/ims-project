import { Injectable } from "@nestjs/common";
import { Prisma, Status, UserRole } from "@prisma/client";
import { AuthUser } from "../auth/types/auth-user.type";
import { PrismaService } from "../prisma/prisma.service";

@Injectable()
export class DashboardService {
  constructor(private readonly prisma: PrismaService) {}

  async getSummary(user: AuthUser) {
    const todayRange = this.getTodayRange();
    const itemBranchWhere = this.itemBranchWhere(user);
    const transactionBranchWhere = this.transactionBranchWhere(user);
    const lowStockWhere = this.getLowStockWhere(itemBranchWhere);

    const [
      totalItems,
      lowStockItems,
      emptyStockItems,
      transactionsToday,
      recentTransactions,
      lowStockList,
    ] = await this.prisma.$transaction([
      this.prisma.item.count({
        where: {
          status: Status.ACTIVE,
          ...itemBranchWhere,
        },
      }),
      this.prisma.item.count({
        where: lowStockWhere,
      }),
      this.prisma.item.count({
        where: {
          status: Status.ACTIVE,
          ...itemBranchWhere,
          currentStock: 0,
        },
      }),
      this.prisma.stockTransaction.count({
        where: {
          ...transactionBranchWhere,
          transactionDate: {
            gte: todayRange.start,
            lt: todayRange.end,
          },
        },
      }),
      this.prisma.stockTransaction.findMany({
        where: transactionBranchWhere,
        include: this.transactionInclude(),
        orderBy: [
          {
            transactionDate: "desc",
          },
          {
            createdAt: "desc",
          },
        ],
        take: 10,
      }),
      this.prisma.item.findMany({
        where: lowStockWhere,
        include: {
          category: true,
          supplier: true,
        },
        orderBy: [
          {
            currentStock: "asc",
          },
          {
            name: "asc",
          },
        ],
        take: 10,
      }),
    ]);

    return {
      totalItems,
      lowStockItems,
      emptyStockItems,
      transactionsToday,
      recentTransactions,
      lowStockList,
      branchStockSummary:
        user.role === UserRole.PUSAT
          ? await this.getBranchStockSummary()
          : undefined,
    };
  }

  private getLowStockWhere(
    branchWhere: Prisma.ItemWhereInput = {},
  ): Prisma.ItemWhereInput {
    return {
      status: Status.ACTIVE,
      ...branchWhere,
      currentStock: {
        gt: 0,
        lte: this.prisma.item.fields.minimumStock,
      },
    };
  }

  private itemBranchWhere(user: AuthUser): Prisma.ItemWhereInput {
    if (user.role === UserRole.PUSAT) {
      return {};
    }

    return {
      branchId: this.requireBranchId(user),
    };
  }

  private transactionBranchWhere(
    user: AuthUser,
  ): Prisma.StockTransactionWhereInput {
    if (user.role === UserRole.PUSAT) {
      return {};
    }

    return {
      branchId: this.requireBranchId(user),
    };
  }

  private async getBranchStockSummary() {
    const branches = await this.prisma.branch.findMany({
      where: {
        status: Status.ACTIVE,
      },
      orderBy: {
        name: "asc",
      },
    });

    return Promise.all(
      branches.map(async (branch) => {
        const branchWhere = {
          branchId: branch.id,
        };
        const [totalItems, lowStockItems, emptyStockItems] =
          await this.prisma.$transaction([
            this.prisma.item.count({
              where: {
                status: Status.ACTIVE,
                ...branchWhere,
              },
            }),
            this.prisma.item.count({
              where: this.getLowStockWhere(branchWhere),
            }),
            this.prisma.item.count({
              where: {
                status: Status.ACTIVE,
                ...branchWhere,
                currentStock: 0,
              },
            }),
          ]);

        return {
          branch,
          totalItems,
          lowStockItems,
          emptyStockItems,
        };
      }),
    );
  }

  private getTodayRange() {
    const start = new Date();
    start.setHours(0, 0, 0, 0);

    const end = new Date(start);
    end.setDate(end.getDate() + 1);

    return {
      start,
      end,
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

  private requireBranchId(user: AuthUser) {
    if (!user.branchId) {
      throw new Error("User branch not found");
    }

    return user.branchId;
  }
}
