import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { Prisma, Status, UserRole } from "@prisma/client";
import * as bcrypt from "bcrypt";
import { PrismaService } from "../prisma/prisma.service";
import { CreateUserDto } from "./dto/create-user.dto";
import { UpdateUserDto } from "./dto/update-user.dto";
import { UserQueryDto } from "./dto/user-query.dto";

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(query: UserQueryDto) {
    const page = query.page;
    const limit = query.limit;
    const where = this.buildWhere(query);

    const [data, total] = await this.prisma.$transaction([
      this.prisma.user.findMany({
        where,
        orderBy: {
          createdAt: "desc",
        },
        select: this.userSelect(),
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.prisma.user.count({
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

  async findOne(id: string) {
    const user = await this.prisma.user.findUnique({
      where: {
        id,
      },
      select: this.userSelect(),
    });

    if (!user) {
      throw new NotFoundException(`User ${id} not found`);
    }

    return user;
  }

  async create(createUserDto: CreateUserDto) {
    try {
      return await this.prisma.user.create({
        data: {
          name: createUserDto.name,
          email: createUserDto.email,
          password: await this.hashPassword(createUserDto.password),
          role: createUserDto.role ?? UserRole.CABANG,
          status: createUserDto.status ?? Status.ACTIVE,
          branchId: await this.resolveBranchId(createUserDto),
        },
        select: this.userSelect(),
      });
    } catch (error) {
      this.handleKnownError(error);
    }
  }

  async update(id: string, updateUserDto: UpdateUserDto, currentUserId: string) {
    this.validateSelfUpdate(id, updateUserDto, currentUserId);

    try {
      return await this.prisma.user.update({
        where: {
          id,
        },
        data: await this.toUpdateInput(updateUserDto),
        select: this.userSelect(),
      });
    } catch (error) {
      this.handleKnownError(error, id);
    }
  }

  async remove(id: string, currentUserId: string) {
    if (id === currentUserId) {
      throw new BadRequestException("Cannot deactivate your own account");
    }

    try {
      return await this.prisma.user.update({
        where: {
          id,
        },
        data: {
          status: Status.INACTIVE,
        },
        select: this.userSelect(),
      });
    } catch (error) {
      this.handleKnownError(error, id);
    }
  }

  private buildWhere(query: UserQueryDto): Prisma.UserWhereInput {
    const where: Prisma.UserWhereInput = {};

    if (query.search) {
      where.OR = [
        {
          name: {
            contains: query.search,
            mode: "insensitive",
          },
        },
        {
          email: {
            contains: query.search,
            mode: "insensitive",
          },
        },
      ];
    }

    if (query.role) {
      where.role = query.role;
    }

    if (query.status) {
      where.status = query.status;
    }

    if (query.branchId) {
      where.branchId = query.branchId;
    }

    return where;
  }

  private async toUpdateInput(
    updateUserDto: UpdateUserDto,
  ): Promise<Prisma.UserUpdateInput> {
    const data: Prisma.UserUpdateInput = {};

    if (updateUserDto.name !== undefined) {
      data.name = updateUserDto.name;
    }

    if (updateUserDto.email !== undefined) {
      data.email = updateUserDto.email;
    }

    if (updateUserDto.password !== undefined) {
      data.password = await this.hashPassword(updateUserDto.password);
    }

    if (updateUserDto.role !== undefined) {
      data.role = updateUserDto.role;
    }

    if (updateUserDto.status !== undefined) {
      data.status = updateUserDto.status;
    }

    if (
      updateUserDto.branchId !== undefined ||
      updateUserDto.branchCode ||
      updateUserDto.branchName
    ) {
      data.branch = {
        connect: {
          id: await this.resolveBranchId(updateUserDto),
        },
      };
    }

    return data;
  }

  private validateSelfUpdate(
    id: string,
    updateUserDto: UpdateUserDto,
    currentUserId: string,
  ) {
    if (id !== currentUserId) {
      return;
    }

    if (updateUserDto.status === Status.INACTIVE) {
      throw new BadRequestException("Cannot deactivate your own account");
    }

    if (updateUserDto.role && updateUserDto.role !== UserRole.PUSAT) {
      throw new BadRequestException("Cannot change your own pusat role");
    }
  }

  private async resolveBranchId(dto: CreateUserDto | UpdateUserDto) {
    if (dto.role === UserRole.PUSAT) {
      const branch = await this.prisma.branch.upsert({
        where: {
          code: "PUSAT",
        },
        update: {
          name: "Pusat",
          status: Status.ACTIVE,
        },
        create: {
          code: "PUSAT",
          name: "Pusat",
          status: Status.ACTIVE,
        },
      });

      return branch.id;
    }

    if (dto.branchId) {
      const branch = await this.prisma.branch.findUnique({
        where: {
          id: dto.branchId,
        },
      });

      if (!branch) {
        throw new BadRequestException("Invalid branchId");
      }

      return branch.id;
    }

    if (!dto.branchCode || !dto.branchName) {
      throw new BadRequestException("branchCode and branchName are required");
    }

    const branch = await this.prisma.branch.upsert({
      where: {
        code: dto.branchCode,
      },
      update: {
        name: dto.branchName,
        phone: dto.branchPhone ?? undefined,
        address: dto.branchAddress ?? undefined,
        status: Status.ACTIVE,
      },
      create: {
        code: dto.branchCode,
        name: dto.branchName,
        phone: dto.branchPhone ?? undefined,
        address: dto.branchAddress ?? undefined,
        status: Status.ACTIVE,
      },
    });

    return branch.id;
  }

  private hashPassword(password: string) {
    return bcrypt.hash(password, 10);
  }

  private userSelect() {
    return {
      id: true,
      name: true,
      email: true,
      role: true,
      status: true,
      branchId: true,
      branch: true,
      createdAt: true,
      updatedAt: true,
    } satisfies Prisma.UserSelect;
  }

  private handleKnownError(error: unknown, id?: string): never {
    if (error instanceof Prisma.PrismaClientKnownRequestError) {
      if (error.code === "P2002") {
        throw new ConflictException("User email already exists");
      }

      if (error.code === "P2025") {
        throw new NotFoundException(`User ${id ?? ""} not found`.trim());
      }
    }

    throw error;
  }
}
