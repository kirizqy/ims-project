import { Prisma, Status, UserRole } from "@prisma/client";
import { AuthUser } from "../auth/types/auth-user.type";
import { PrismaService } from "../prisma/prisma.service";
import { ItemsService } from "./items.service";

describe("ItemsService", () => {
  const cabangUser: AuthUser = {
    id: "user-cabang",
    name: "Cabang",
    email: "cabang@example.com",
    role: UserRole.CABANG,
    status: Status.ACTIVE,
    branchId: "branch-1",
    createdAt: new Date("2026-05-01T00:00:00.000Z"),
    updatedAt: new Date("2026-05-01T00:00:00.000Z"),
  };

  let prisma: {
    category: {
      findFirst: jest.Mock;
    };
    supplier: {
      findFirst: jest.Mock;
    };
    item: {
      create: jest.Mock;
    };
  };
  let service: ItemsService;

  beforeEach(() => {
    prisma = {
      category: {
        findFirst: jest.fn().mockResolvedValue({ id: "category-1" }),
      },
      supplier: {
        findFirst: jest.fn().mockResolvedValue({ id: "supplier-1" }),
      },
      item: {
        create: jest.fn(),
      },
    };
    service = new ItemsService(prisma as unknown as PrismaService);
  });

  it("create item valid", async () => {
    const createdItem = {
      id: "item-1",
      code: "ITEM-001",
      name: "Barang Test",
      branchId: "branch-1",
      categoryId: "category-1",
      supplierId: "supplier-1",
      unit: "pcs",
      currentStock: new Prisma.Decimal(10),
      minimumStock: new Prisma.Decimal(2),
      status: Status.ACTIVE,
    };
    prisma.item.create.mockResolvedValue(createdItem);

    const result = await service.create(
      {
        code: "ITEM-001",
        name: "Barang Test",
        categoryId: "category-1",
        supplierId: "supplier-1",
        unit: "pcs",
        currentStock: 10,
        minimumStock: 2,
        status: Status.ACTIVE,
      },
      cabangUser,
    );

    expect(prisma.category.findFirst).toHaveBeenCalledWith({
      where: {
        id: "category-1",
        branchId: "branch-1",
      },
      select: {
        id: true,
      },
    });
    expect(prisma.supplier.findFirst).toHaveBeenCalledWith({
      where: {
        id: "supplier-1",
        branchId: "branch-1",
      },
      select: {
        id: true,
      },
    });
    expect(prisma.item.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        branchId: "branch-1",
        code: "ITEM-001",
        name: "Barang Test",
        unit: "pcs",
        currentStock: 10,
        minimumStock: 2,
      }) as Prisma.ItemUncheckedCreateInput,
      include: {
        branch: true,
        category: true,
        supplier: true,
      },
    });
    expect(result).toBe(createdItem);
  });
});
