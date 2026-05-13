import { BadRequestException } from "@nestjs/common";
import { Prisma, Status, StockTransactionType, UserRole } from "@prisma/client";
import { AuthUser } from "../auth/types/auth-user.type";
import { PrismaService } from "../prisma/prisma.service";
import { StockService } from "./stock.service";

describe("StockService", () => {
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

  let tx: {
    item: {
      findFirst: jest.Mock;
      update: jest.Mock;
    };
    stockTransaction: {
      findFirst: jest.Mock;
      create: jest.Mock;
    };
  };
  let prisma: {
    $transaction: jest.Mock;
  };
  let service: StockService;

  beforeEach(() => {
    tx = {
      item: {
        findFirst: jest.fn(),
        update: jest.fn().mockResolvedValue({}),
      },
      stockTransaction: {
        findFirst: jest.fn().mockResolvedValue(null),
        create: jest.fn(),
      },
    };
    prisma = {
      $transaction: jest.fn((operation: (client: typeof tx) => Promise<unknown>) =>
        operation(tx),
      ),
    };
    service = new StockService(prisma as unknown as PrismaService);
  });

  it("stock in menambah currentStock", async () => {
    tx.item.findFirst.mockResolvedValue({
      id: "item-1",
      branchId: "branch-1",
      currentStock: new Prisma.Decimal(10),
      status: Status.ACTIVE,
    });
    tx.stockTransaction.create.mockResolvedValue({
      id: "transaction-1",
      type: StockTransactionType.IN,
    });

    const result = await service.stockIn(
      {
        itemId: "item-1",
        quantity: 5,
        transactionDate: "2026-05-13T00:00:00.000Z",
      },
      cabangUser,
    );

    expect(tx.item.update).toHaveBeenCalledWith({
      where: {
        id: "item-1",
      },
      data: {
        currentStock: new Prisma.Decimal(15),
      },
    });
    expect(tx.stockTransaction.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        branchId: "branch-1",
        itemId: "item-1",
        type: StockTransactionType.IN,
        quantity: new Prisma.Decimal(5),
        stockBefore: new Prisma.Decimal(10),
        stockAfter: new Prisma.Decimal(15),
        createdById: "user-cabang",
      }) as Prisma.StockTransactionUncheckedCreateInput,
      include: expect.any(Object) as Prisma.StockTransactionInclude,
    });
    expect(result).toEqual({
      id: "transaction-1",
      type: StockTransactionType.IN,
    });
  });

  it("stock out mengurangi currentStock", async () => {
    tx.item.findFirst.mockResolvedValue({
      id: "item-1",
      branchId: "branch-1",
      currentStock: new Prisma.Decimal(10),
      status: Status.ACTIVE,
    });
    tx.stockTransaction.create.mockResolvedValue({
      id: "transaction-1",
      type: StockTransactionType.OUT,
    });

    await service.stockOut(
      {
        itemId: "item-1",
        quantity: 4,
      },
      cabangUser,
    );

    expect(tx.item.update).toHaveBeenCalledWith({
      where: {
        id: "item-1",
      },
      data: {
        currentStock: new Prisma.Decimal(6),
      },
    });
    expect(tx.stockTransaction.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        type: StockTransactionType.OUT,
        quantity: new Prisma.Decimal(4),
        stockBefore: new Prisma.Decimal(10),
        stockAfter: new Prisma.Decimal(6),
      }) as Prisma.StockTransactionUncheckedCreateInput,
      include: expect.any(Object) as Prisma.StockTransactionInclude,
    });
  });

  it("stock out ditolak jika stok tidak cukup", async () => {
    tx.item.findFirst.mockResolvedValue({
      id: "item-1",
      branchId: "branch-1",
      currentStock: new Prisma.Decimal(3),
      status: Status.ACTIVE,
    });

    await expect(
      service.stockOut(
        {
          itemId: "item-1",
          quantity: 4,
        },
        cabangUser,
      ),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(tx.item.update).not.toHaveBeenCalled();
    expect(tx.stockTransaction.create).not.toHaveBeenCalled();
  });

  it("adjustment mengubah stok dengan benar", async () => {
    tx.item.findFirst.mockResolvedValue({
      id: "item-1",
      branchId: "branch-1",
      currentStock: new Prisma.Decimal(10),
      status: Status.ACTIVE,
    });
    tx.stockTransaction.create.mockResolvedValue({
      id: "transaction-1",
      type: StockTransactionType.ADJUSTMENT,
    });

    await service.adjustment(
      {
        itemId: "item-1",
        newStock: 7,
        notes: "Stock opname",
      },
      cabangUser,
    );

    expect(tx.item.update).toHaveBeenCalledWith({
      where: {
        id: "item-1",
      },
      data: {
        currentStock: new Prisma.Decimal(7),
      },
    });
    expect(tx.stockTransaction.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        type: StockTransactionType.ADJUSTMENT,
        quantity: new Prisma.Decimal(-3),
        stockBefore: new Prisma.Decimal(10),
        stockAfter: new Prisma.Decimal(7),
        notes: "Stock opname",
      }) as Prisma.StockTransactionUncheckedCreateInput,
      include: expect.any(Object) as Prisma.StockTransactionInclude,
    });
  });
});
