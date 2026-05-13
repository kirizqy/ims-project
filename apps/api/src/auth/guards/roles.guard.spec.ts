import { ForbiddenException } from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import { ExecutionContextHost } from "@nestjs/core/helpers/execution-context-host";
import { Status, UserRole } from "@prisma/client";
import { RolesGuard } from "./roles.guard";

describe("RolesGuard", () => {
  it("viewer/pusat tidak boleh akses create/update/delete yang hanya untuk cabang", () => {
    const reflector = {
      getAllAndOverride: jest.fn().mockReturnValue([UserRole.CABANG]),
    };
    const guard = new RolesGuard(reflector as unknown as Reflector);
    const request = {
      user: {
        id: "pusat-1",
        name: "Pusat",
        email: "pusat@example.com",
        role: UserRole.PUSAT,
        status: Status.ACTIVE,
        branchId: "branch-pusat",
        createdAt: new Date(),
        updatedAt: new Date(),
      },
    };
    const context = new ExecutionContextHost([request]);

    expect(() => guard.canActivate(context)).toThrow(ForbiddenException);
  });
});
