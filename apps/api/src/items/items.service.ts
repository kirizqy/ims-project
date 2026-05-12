import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { Prisma, Status, UserRole } from "@prisma/client";
import { AuthUser } from "../auth/types/auth-user.type";
import { PrismaService } from "../prisma/prisma.service";
import { CreateItemDto } from "./dto/create-item.dto";
import { ItemQueryDto } from "./dto/item-query.dto";
import { UpdateItemDto } from "./dto/update-item.dto";

@Injectable()
export class ItemsService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(query: ItemQueryDto, user: AuthUser) {
    const page = query.page;
    const limit = query.limit;
    const where = this.buildWhere(query, user);

    const [data, total] = await this.prisma.$transaction([
      this.prisma.item.findMany({
        where,
        include: {
          branch: true,
          category: true,
          supplier: true,
        },
        orderBy: {
          createdAt: "desc",
        },
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.prisma.item.count({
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

  async findOne(id: string, user: AuthUser) {
    const item = await this.prisma.item.findFirst({
      where: {
        id,
        ...this.branchWhere(user),
      },
      include: {
        branch: true,
        category: true,
        supplier: true,
      },
    });

    if (!item) {
      throw new NotFoundException(`Item ${id} not found`);
    }

    return item;
  }

  async create(createItemDto: CreateItemDto, user: AuthUser) {
    const branchId = this.requireBranchId(user);
    await this.validateRelations(createItemDto, branchId);

    try {
      return await this.prisma.item.create({
        data: this.toCreateInput(createItemDto, branchId),
        include: {
          branch: true,
          category: true,
          supplier: true,
        },
      });
    } catch (error) {
      this.handleKnownError(error);
    }
  }

  async update(id: string, updateItemDto: UpdateItemDto, user: AuthUser) {
    const item = await this.findOne(id, user);
    await this.validateRelations(updateItemDto, item.branchId);

    try {
      return await this.prisma.item.update({
        where: {
          id,
        },
        data: this.toUpdateInput(updateItemDto),
        include: {
          branch: true,
          category: true,
          supplier: true,
        },
      });
    } catch (error) {
      this.handleKnownError(error, id);
    }
  }

  async remove(id: string, user: AuthUser) {
    await this.findOne(id, user);

    try {
      return await this.prisma.item.update({
        where: {
          id,
        },
        data: {
          status: Status.INACTIVE,
        },
        include: {
          branch: true,
          category: true,
          supplier: true,
        },
      });
    } catch (error) {
      this.handleKnownError(error, id);
    }
  }

  private buildWhere(query: ItemQueryDto, user: AuthUser): Prisma.ItemWhereInput {
    const where: Prisma.ItemWhereInput = {
      ...this.branchWhere(user, query.branchId),
    };

    if (query.search) {
      where.OR = [
        {
          code: {
            contains: query.search,
            mode: "insensitive",
          },
        },
        {
          name: {
            contains: query.search,
            mode: "insensitive",
          },
        },
      ];
    }

    if (query.status) {
      where.status = query.status;
    }

    if (query.categoryId) {
      where.categoryId = query.categoryId;
    }

    if (query.supplierId) {
      where.supplierId = query.supplierId;
    }

    return where;
  }

  private toCreateInput(
    createItemDto: CreateItemDto,
    branchId: string,
  ): Prisma.ItemUncheckedCreateInput {
    return {
      code: createItemDto.code,
      name: createItemDto.name,
      branchId,
      categoryId: createItemDto.categoryId ?? undefined,
      supplierId: createItemDto.supplierId ?? undefined,
      unit: createItemDto.unit,
      currentStock: createItemDto.currentStock ?? undefined,
      minimumStock: createItemDto.minimumStock ?? undefined,
      targetStockDays: createItemDto.targetStockDays ?? undefined,
      leadTimeDays: createItemDto.leadTimeDays ?? undefined,
      purchasePrice: createItemDto.purchasePrice ?? undefined,
      sellingPrice: createItemDto.sellingPrice ?? undefined,
      status: createItemDto.status ?? undefined,
    };
  }

  private toUpdateInput(
    updateItemDto: UpdateItemDto,
  ): Prisma.ItemUncheckedUpdateInput {
    const data: Prisma.ItemUncheckedUpdateInput = {};

    if (updateItemDto.code !== undefined) {
      data.code = updateItemDto.code;
    }

    if (updateItemDto.name !== undefined) {
      data.name = updateItemDto.name;
    }

    if (updateItemDto.categoryId !== undefined) {
      data.categoryId = updateItemDto.categoryId;
    }

    if (updateItemDto.supplierId !== undefined) {
      data.supplierId = updateItemDto.supplierId;
    }

    if (updateItemDto.unit !== undefined) {
      data.unit = updateItemDto.unit;
    }

    if (updateItemDto.currentStock !== undefined) {
      data.currentStock = updateItemDto.currentStock;
    }

    if (updateItemDto.minimumStock !== undefined) {
      data.minimumStock = updateItemDto.minimumStock;
    }

    if (updateItemDto.targetStockDays !== undefined) {
      data.targetStockDays = updateItemDto.targetStockDays;
    }

    if (updateItemDto.leadTimeDays !== undefined) {
      data.leadTimeDays = updateItemDto.leadTimeDays;
    }

    if (updateItemDto.purchasePrice !== undefined) {
      data.purchasePrice = updateItemDto.purchasePrice;
    }

    if (updateItemDto.sellingPrice !== undefined) {
      data.sellingPrice = updateItemDto.sellingPrice;
    }

    if (updateItemDto.status !== undefined) {
      data.status = updateItemDto.status;
    }

    return data;
  }

  private branchWhere(
    user: AuthUser,
    requestedBranchId?: string,
  ): Prisma.ItemWhereInput {
    if (user.role === UserRole.PUSAT) {
      return requestedBranchId ? { branchId: requestedBranchId } : {};
    }

    return {
      branchId: this.requireBranchId(user),
    };
  }

  private async validateRelations(
    dto: Pick<CreateItemDto, "categoryId" | "supplierId">,
    branchId: string,
  ) {
    if (dto.categoryId) {
      const category = await this.prisma.category.findFirst({
        where: {
          id: dto.categoryId,
          branchId,
        },
        select: {
          id: true,
        },
      });

      if (!category) {
        throw new BadRequestException("Invalid categoryId");
      }
    }

    if (dto.supplierId) {
      const supplier = await this.prisma.supplier.findFirst({
        where: {
          id: dto.supplierId,
          branchId,
        },
        select: {
          id: true,
        },
      });

      if (!supplier) {
        throw new BadRequestException("Invalid supplierId");
      }
    }
  }

  private requireBranchId(user: AuthUser) {
    if (!user.branchId) {
      throw new NotFoundException("User branch not found");
    }

    return user.branchId;
  }

  private handleKnownError(error: unknown, id?: string): never {
    if (error instanceof Prisma.PrismaClientKnownRequestError) {
      if (error.code === "P2002") {
        throw new ConflictException("Item code already exists");
      }

      if (error.code === "P2003") {
        throw new BadRequestException("Invalid categoryId or supplierId");
      }

      if (error.code === "P2025") {
        throw new NotFoundException(`Item ${id ?? ""} not found`.trim());
      }
    }

    throw error;
  }
}
