import { Prisma, Status, StockTransactionType, UserRole } from "@prisma/client";
import { AuthUser } from "../auth/types/auth-user.type";
import { PrismaService } from "../prisma/prisma.service";
import { AnalyticsService } from "./analytics.service";

describe("AnalyticsService", () => {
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
    item: {
      findMany: jest.Mock;
    };
    stockTransaction: {
      groupBy: jest.Mock;
    };
  };
  let service: AnalyticsService;

  beforeEach(() => {
    prisma = {
      item: {
        findMany: jest.fn(),
      },
      stockTransaction: {
        groupBy: jest.fn(),
      },
    };
    service = new AnalyticsService(prisma as unknown as PrismaService);
  });

  it("analytics menghitung averageDailyUsage, estimatedDaysUntilEmpty, dan restockRecommendation", async () => {
    prisma.item.findMany.mockResolvedValue([
      {
        id: "item-1",
        code: "ITEM-001",
        name: "Barang Test",
        branchId: "branch-1",
        categoryId: null,
        supplierId: null,
        unit: "pcs",
        currentStock: new Prisma.Decimal(5),
        minimumStock: new Prisma.Decimal(4),
        targetStockDays: 10,
        leadTimeDays: 2,
        branch: null,
        category: null,
        supplier: null,
      },
    ]);
    prisma.stockTransaction.groupBy.mockResolvedValue([
      {
        itemId: "item-1",
        _sum: {
          quantity: new Prisma.Decimal(30),
        },
      },
    ]);

    const result = await service.getStockAnalytics(
      {
        periodDays: 30,
      },
      cabangUser,
    );

    expect(prisma.item.findMany).toHaveBeenCalledWith({
      where: {
        status: Status.ACTIVE,
        branchId: "branch-1",
      },
      include: {
        branch: true,
        category: true,
        supplier: true,
      },
      orderBy: {
        name: "asc",
      },
    });
    expect(prisma.stockTransaction.groupBy).toHaveBeenCalledWith({
      by: ["itemId"],
      where: {
        itemId: {
          in: ["item-1"],
        },
        type: StockTransactionType.OUT,
        transactionDate: {
          gte: expect.any(Date) as Date,
        },
      },
      _sum: {
        quantity: true,
      },
    });
    expect(result.data[0]).toEqual(
      expect.objectContaining({
        currentStock: 5,
        minimumStock: 4,
        totalOut: 30,
        averageDailyUsage: 1,
        estimatedDaysUntilEmpty: 5,
        restockRecommendation: 7,
      }),
    );
  });
});
