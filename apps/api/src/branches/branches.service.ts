import { Injectable, NotFoundException } from "@nestjs/common";
import { UserRole } from "@prisma/client";
import { AuthUser } from "../auth/types/auth-user.type";
import { PrismaService } from "../prisma/prisma.service";

@Injectable()
export class BranchesService {
  constructor(private readonly prisma: PrismaService) {}

  findAll(user: AuthUser) {
    if (user.role === UserRole.PUSAT) {
      return this.prisma.branch.findMany({
        orderBy: {
          name: "asc",
        },
      });
    }

    if (!user.branchId) {
      throw new NotFoundException("User branch not found");
    }

    return this.prisma.branch.findMany({
      where: {
        id: user.branchId,
      },
    });
  }

  async findMe(user: AuthUser) {
    if (!user.branchId) {
      throw new NotFoundException("User branch not found");
    }

    const branch = await this.prisma.branch.findUnique({
      where: {
        id: user.branchId,
      },
    });

    if (!branch) {
      throw new NotFoundException("User branch not found");
    }

    return branch;
  }
}
