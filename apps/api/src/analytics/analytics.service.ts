import { Injectable } from "@nestjs/common";
import { Prisma, Status, StockTransactionType, UserRole } from "@prisma/client";
import { AuthUser } from "../auth/types/auth-user.type";
import { PrismaService } from "../prisma/prisma.service";
import { StockAnalyticsQueryDto } from "./dto/stock-analytics-query.dto";

type StockAnalyticsStatus =
  | "EMPTY"
  | "CRITICAL"
  | "LOW"
  | "SAFE"
  | "SLOW_MOVING";

@Injectable()
export class AnalyticsService {
  private readonly slowMovingAverageDailyUsageThreshold = 0.1;

  constructor(private readonly prisma: PrismaService) {}

  async getStockAnalytics(query: StockAnalyticsQueryDto, user: AuthUser) {
    const itemWhere = this.buildItemWhere(query, user);
    const periodStart = this.getPeriodStart(query.periodDays);
    const items = await this.prisma.item.findMany({
      where: itemWhere,
      include: {
        branch: true,
        category: true,
        supplier: true,
      },
      orderBy: {
        name: "asc",
      },
    });
    const itemIds = items.map((item) => item.id);
    const stockOutByItem = itemIds.length
      ? await this.prisma.stockTransaction.groupBy({
          by: ["itemId"],
          where: {
            itemId: {
              in: itemIds,
            },
            type: StockTransactionType.OUT,
            transactionDate: {
              gte: periodStart,
            },
          },
          _sum: {
            quantity: true,
          },
        })
      : [];
    const totalOutByItemId = new Map(
      stockOutByItem.map((stockOut) => [
        stockOut.itemId,
        stockOut._sum.quantity?.toNumber() ?? 0,
      ]),
    );

    return {
      periodDays: query.periodDays,
      data: items.map((item) => {
        const currentStock = item.currentStock.toNumber();
        const minimumStock = item.minimumStock.toNumber();
        const totalOut = totalOutByItemId.get(item.id) ?? 0;
        const averageDailyUsage = totalOut / query.periodDays;
        const estimatedDaysUntilEmpty =
          averageDailyUsage === 0 ? null : currentStock / averageDailyUsage;
        const restockRecommendation = this.getRestockRecommendation({
          averageDailyUsage,
          currentStock,
          leadTimeDays: item.leadTimeDays,
          minimumStock,
          targetStockDays: item.targetStockDays,
        });

        return {
          id: item.id,
          code: item.code,
          name: item.name,
          branchId: item.branchId,
          categoryId: item.categoryId,
          supplierId: item.supplierId,
          unit: item.unit,
          branch: item.branch,
          category: item.category,
          supplier: item.supplier,
          currentStock,
          minimumStock,
          totalOut,
          averageDailyUsage,
          estimatedDaysUntilEmpty,
          restockRecommendation,
          status: this.getStatus({
            currentStock,
            minimumStock,
            totalOut,
            averageDailyUsage,
            estimatedDaysUntilEmpty,
          }),
        };
      }),
    };
  }

  private buildItemWhere(
    query: StockAnalyticsQueryDto,
    user: AuthUser,
  ): Prisma.ItemWhereInput {
    const where: Prisma.ItemWhereInput = {
      status: Status.ACTIVE,
      ...this.branchWhere(user, query.branchId),
    };

    if (query.categoryId) {
      where.categoryId = query.categoryId;
    }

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

    return where;
  }

  private branchWhere(
    user: AuthUser,
    requestedBranchId?: string,
  ): Prisma.ItemWhereInput {
    if (user.role === UserRole.PUSAT) {
      return requestedBranchId ? { branchId: requestedBranchId } : {};
    }

    if (!user.branchId) {
      return {
        branchId: "__missing_branch__",
      };
    }

    return {
      branchId: user.branchId,
    };
  }

  private getPeriodStart(periodDays: number) {
    const periodStart = new Date();
    periodStart.setDate(periodStart.getDate() - periodDays);

    return periodStart;
  }

  private getRestockRecommendation(params: {
    averageDailyUsage: number;
    currentStock: number;
    leadTimeDays: number | null;
    minimumStock: number;
    targetStockDays: number | null;
  }) {
    const planningDays =
      (params.targetStockDays ?? 0) + (params.leadTimeDays ?? 0);
    const forecastTargetStock =
      params.averageDailyUsage > 0 && planningDays > 0
        ? params.averageDailyUsage * planningDays
        : 0;
    const targetStock = Math.max(params.minimumStock, forecastTargetStock);
    const recommendation = targetStock - params.currentStock;

    return recommendation > 0 ? recommendation : 0;
  }

  private getStatus(params: {
    currentStock: number;
    minimumStock: number;
    totalOut: number;
    averageDailyUsage: number;
    estimatedDaysUntilEmpty: number | null;
  }): StockAnalyticsStatus {
    if (params.currentStock === 0) {
      return "EMPTY";
    }

    if (this.isSlowMoving(params.totalOut, params.averageDailyUsage)) {
      return "SLOW_MOVING";
    }

    if (
      params.estimatedDaysUntilEmpty !== null &&
      params.estimatedDaysUntilEmpty <= 3
    ) {
      return "CRITICAL";
    }

    if (params.currentStock <= params.minimumStock) {
      return "LOW";
    }

    return "SAFE";
  }

  private isSlowMoving(totalOut: number, averageDailyUsage: number) {
    return (
      totalOut === 0 ||
      averageDailyUsage < this.slowMovingAverageDailyUsageThreshold
    );
  }
}
