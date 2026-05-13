import { Injectable, NotFoundException } from "@nestjs/common";
import { Prisma, UserRole } from "@prisma/client";
import { AuthUser } from "../auth/types/auth-user.type";
import { PrismaService } from "../prisma/prisma.service";
import { CategoryQueryDto } from "./dto/category-query.dto";
import { CreateCategoryDto } from "./dto/create-category.dto";
import { UpdateCategoryDto } from "./dto/update-category.dto";

@Injectable()
export class CategoriesService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(query: CategoryQueryDto, user: AuthUser) {
    const page = query.page;
    const limit = query.limit;
    const where = this.buildWhere(query, user);
    const [data, total] = await this.prisma.$transaction([
      this.prisma.category.findMany({
        where,
        include: {
          branch: true,
        },
        orderBy: {
          name: "asc",
        },
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.prisma.category.count({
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

  create(createCategoryDto: CreateCategoryDto, user: AuthUser) {
    return this.prisma.category.create({
      data: {
        ...createCategoryDto,
        branchId: this.requireBranchId(user),
      },
      include: {
        branch: true,
      },
    });
  }

  async update(id: string, updateCategoryDto: UpdateCategoryDto, user: AuthUser) {
    try {
      await this.ensureScopedCategory(id, user);

      return await this.prisma.category.update({
        where: {
          id,
        },
        data: updateCategoryDto,
        include: {
          branch: true,
        },
      });
    } catch (error) {
      this.handleKnownError(error, id);
    }
  }

  async remove(id: string, user: AuthUser) {
    try {
      await this.ensureScopedCategory(id, user);

      return await this.prisma.category.delete({
        where: {
          id,
        },
        include: {
          branch: true,
        },
      });
    } catch (error) {
      this.handleKnownError(error, id);
    }
  }

  private buildWhere(
    query: CategoryQueryDto,
    user: AuthUser,
  ): Prisma.CategoryWhereInput {
    const where: Prisma.CategoryWhereInput = this.branchWhere(
      user,
      query.branchId,
    );

    if (query.search) {
      where.name = {
        contains: query.search,
        mode: "insensitive",
      };
    }

    return where;
  }

  private branchWhere(
    user: AuthUser,
    requestedBranchId?: string,
  ): Prisma.CategoryWhereInput {
    if (user.role === UserRole.PUSAT) {
      return requestedBranchId ? { branchId: requestedBranchId } : {};
    }

    return {
      branchId: this.requireBranchId(user),
    };
  }

  private async ensureScopedCategory(id: string, user: AuthUser) {
    const category = await this.prisma.category.findFirst({
      where: {
        id,
        ...this.branchWhere(user),
      },
      select: {
        id: true,
      },
    });

    if (!category) {
      throw new NotFoundException(`Category ${id} not found`);
    }
  }

  private requireBranchId(user: AuthUser) {
    if (!user.branchId) {
      throw new NotFoundException("User branch not found");
    }

    return user.branchId;
  }

  private handleKnownError(error: unknown, id: string): never {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2025"
    ) {
      throw new NotFoundException(`Category ${id} not found`);
    }

    throw error;
  }
}
