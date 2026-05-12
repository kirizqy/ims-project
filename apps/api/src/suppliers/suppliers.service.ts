import { Injectable, NotFoundException } from "@nestjs/common";
import { Prisma, UserRole } from "@prisma/client";
import { AuthUser } from "../auth/types/auth-user.type";
import { PrismaService } from "../prisma/prisma.service";
import { CreateSupplierDto } from "./dto/create-supplier.dto";
import { UpdateSupplierDto } from "./dto/update-supplier.dto";

@Injectable()
export class SuppliersService {
  constructor(private readonly prisma: PrismaService) {}

  findAll(user: AuthUser) {
    return this.prisma.supplier.findMany({
      where: this.branchWhere(user),
      include: {
        branch: true,
      },
      orderBy: {
        name: "asc",
      },
    });
  }

  create(createSupplierDto: CreateSupplierDto, user: AuthUser) {
    return this.prisma.supplier.create({
      data: {
        ...createSupplierDto,
        branchId: this.requireBranchId(user),
      },
      include: {
        branch: true,
      },
    });
  }

  async update(id: string, updateSupplierDto: UpdateSupplierDto, user: AuthUser) {
    try {
      await this.ensureScopedSupplier(id, user);

      return await this.prisma.supplier.update({
        where: {
          id,
        },
        data: updateSupplierDto,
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
      await this.ensureScopedSupplier(id, user);

      return await this.prisma.supplier.delete({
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

  private branchWhere(user: AuthUser): Prisma.SupplierWhereInput {
    if (user.role === UserRole.PUSAT) {
      return {};
    }

    return {
      branchId: this.requireBranchId(user),
    };
  }

  private async ensureScopedSupplier(id: string, user: AuthUser) {
    const supplier = await this.prisma.supplier.findFirst({
      where: {
        id,
        ...this.branchWhere(user),
      },
      select: {
        id: true,
      },
    });

    if (!supplier) {
      throw new NotFoundException(`Supplier ${id} not found`);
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
      throw new NotFoundException(`Supplier ${id} not found`);
    }

    throw error;
  }
}
