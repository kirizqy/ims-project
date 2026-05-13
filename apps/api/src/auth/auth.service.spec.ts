import { UnauthorizedException } from "@nestjs/common";
import { JwtService } from "@nestjs/jwt";
import { Prisma, Status, UserRole } from "@prisma/client";
import * as bcrypt from "bcrypt";
import { PrismaService } from "../prisma/prisma.service";
import { AuthService } from "./auth.service";

jest.mock("bcrypt", () => ({
  compare: jest.fn(),
}));

const bcryptCompare = jest.mocked(bcrypt.compare);

describe("AuthService", () => {
  const activeUser = {
    id: "user-1",
    name: "Admin Pusat",
    email: "admin@example.com",
    password: "hashed-password",
    role: UserRole.PUSAT,
    status: Status.ACTIVE,
    branchId: "branch-pusat",
    branch: {
      id: "branch-pusat",
      code: "PUSAT",
      name: "Pusat",
      phone: null,
      address: null,
      status: Status.ACTIVE,
      createdAt: new Date("2026-05-01T00:00:00.000Z"),
      updatedAt: new Date("2026-05-01T00:00:00.000Z"),
    },
    createdAt: new Date("2026-05-01T00:00:00.000Z"),
    updatedAt: new Date("2026-05-01T00:00:00.000Z"),
  };

  let jwtService: Pick<JwtService, "signAsync">;
  let prisma: {
    user: {
      findUnique: jest.Mock;
    };
  };
  let service: AuthService;

  beforeEach(() => {
    jwtService = {
      signAsync: jest.fn().mockResolvedValue("access-token"),
    };
    prisma = {
      user: {
        findUnique: jest.fn(),
      },
    };
    service = new AuthService(
      jwtService as JwtService,
      prisma as unknown as PrismaService,
    );
  });

  it("login berhasil", async () => {
    prisma.user.findUnique.mockResolvedValue(activeUser);
    bcryptCompare.mockResolvedValue(true as never);

    const result = await service.login({
      email: "admin@example.com",
      password: "password123",
    });

    expect(prisma.user.findUnique).toHaveBeenCalledWith({
      where: {
        email: "admin@example.com",
      },
      include: {
        branch: true,
      },
    });
    expect(jwtService.signAsync).toHaveBeenCalledWith({
      sub: activeUser.id,
      email: activeUser.email,
      role: activeUser.role,
    });
    expect(result).toEqual({
      accessToken: "access-token",
      user: expect.objectContaining({
        id: activeUser.id,
        email: activeUser.email,
        role: UserRole.PUSAT,
        branchId: "branch-pusat",
      }) as Prisma.JsonObject,
    });
    expect(result.user).not.toHaveProperty("password");
  });

  it("login gagal karena password salah", async () => {
    prisma.user.findUnique.mockResolvedValue(activeUser);
    bcryptCompare.mockResolvedValue(false as never);

    await expect(
      service.login({
        email: "admin@example.com",
        password: "wrong-password",
      }),
    ).rejects.toBeInstanceOf(UnauthorizedException);
    expect(jwtService.signAsync).not.toHaveBeenCalled();
  });
});
