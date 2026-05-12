import { Injectable } from "@nestjs/common";
import { Prisma, UserRole } from "@prisma/client";
import ExcelJS from "exceljs";
import { AuthUser } from "../auth/types/auth-user.type";
import { PrismaService } from "../prisma/prisma.service";
import { StockTransactionsReportQueryDto } from "./dto/stock-transactions-report-query.dto";

@Injectable()
export class ReportsService {
  constructor(private readonly prisma: PrismaService) {}

  getCurrentStockReport(user: AuthUser, branchId?: string) {
    return this.prisma.item.findMany({
      where: this.itemBranchWhere(user, branchId),
      include: {
        branch: true,
        category: true,
        supplier: true,
      },
      orderBy: [
        {
          status: "asc",
        },
        {
          name: "asc",
        },
      ],
    });
  }

  getStockTransactionsReport(
    query: StockTransactionsReportQueryDto,
    user: AuthUser,
  ) {
    return this.prisma.stockTransaction.findMany({
      where: this.buildStockTransactionWhere(query, user),
      include: {
        branch: true,
        item: {
          include: {
            branch: true,
            category: true,
            supplier: true,
          },
        },
        createdBy: {
          select: {
            id: true,
            name: true,
            email: true,
            role: true,
          },
        },
      },
      orderBy: [
        {
          transactionDate: "desc",
        },
        {
          createdAt: "desc",
        },
      ],
    });
  }

  async buildCurrentStockWorkbook(user: AuthUser, branchId?: string) {
    const items = await this.getCurrentStockReport(user, branchId);
    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet("Current Stock");

    worksheet.columns = [
      { header: "Kode", key: "code", width: 18 },
      { header: "Cabang", key: "branch", width: 24 },
      { header: "Nama Barang", key: "name", width: 30 },
      { header: "Kategori", key: "category", width: 22 },
      { header: "Supplier", key: "supplier", width: 24 },
      { header: "Unit", key: "unit", width: 12 },
      { header: "Current Stock", key: "currentStock", width: 16 },
      { header: "Minimum Stock", key: "minimumStock", width: 16 },
      { header: "Status", key: "status", width: 14 },
      { header: "Harga Beli", key: "purchasePrice", width: 16 },
      { header: "Harga Jual", key: "sellingPrice", width: 16 },
    ];

    items.forEach((item) => {
      worksheet.addRow({
        code: item.code,
        branch: item.branch.name,
        name: item.name,
        category: item.category?.name ?? "",
        supplier: item.supplier?.name ?? "",
        unit: item.unit,
        currentStock: this.toNumber(item.currentStock),
        minimumStock: this.toNumber(item.minimumStock),
        status: item.status,
        purchasePrice: item.purchasePrice
          ? this.toNumber(item.purchasePrice)
          : null,
        sellingPrice: item.sellingPrice ? this.toNumber(item.sellingPrice) : null,
      });
    });

    this.formatWorksheet(worksheet);

    return workbook.xlsx.writeBuffer();
  }

  async buildStockTransactionsWorkbook(
    query: StockTransactionsReportQueryDto,
    user: AuthUser,
  ) {
    const transactions = await this.getStockTransactionsReport(query, user);
    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet("Stock Transactions");

    worksheet.columns = [
      { header: "Kode Transaksi", key: "transactionCode", width: 24 },
      { header: "Cabang", key: "branch", width: 24 },
      { header: "Tanggal", key: "transactionDate", width: 22 },
      { header: "Type", key: "type", width: 16 },
      { header: "Kode Barang", key: "itemCode", width: 18 },
      { header: "Nama Barang", key: "itemName", width: 30 },
      { header: "Quantity", key: "quantity", width: 14 },
      { header: "Stock Before", key: "stockBefore", width: 16 },
      { header: "Stock After", key: "stockAfter", width: 16 },
      { header: "Source/Tujuan", key: "sourceOrDestination", width: 28 },
      { header: "Catatan", key: "notes", width: 32 },
      { header: "Dibuat Oleh", key: "createdBy", width: 22 },
    ];

    transactions.forEach((transaction) => {
      worksheet.addRow({
        transactionCode: transaction.transactionCode,
        branch: transaction.branch.name,
        transactionDate: transaction.transactionDate,
        type: transaction.type,
        itemCode: transaction.item.code,
        itemName: transaction.item.name,
        quantity: this.toNumber(transaction.quantity),
        stockBefore: this.toNumber(transaction.stockBefore),
        stockAfter: this.toNumber(transaction.stockAfter),
        sourceOrDestination: transaction.sourceOrDestination ?? "",
        notes: transaction.notes ?? "",
        createdBy: transaction.createdBy.name,
      });
    });

    this.formatWorksheet(worksheet);
    worksheet.getColumn("transactionDate").numFmt = "yyyy-mm-dd hh:mm";

    return workbook.xlsx.writeBuffer();
  }

  private buildStockTransactionWhere(
    query: StockTransactionsReportQueryDto,
    user: AuthUser,
  ): Prisma.StockTransactionWhereInput {
    const where: Prisma.StockTransactionWhereInput = {
      ...this.transactionBranchWhere(user, query.branchId),
    };

    if (query.dateFrom || query.dateTo) {
      where.transactionDate = {
        gte: query.dateFrom ? new Date(query.dateFrom) : undefined,
        lte: query.dateTo ? new Date(query.dateTo) : undefined,
      };
    }

    return where;
  }

  private itemBranchWhere(
    user: AuthUser,
    branchId?: string,
  ): Prisma.ItemWhereInput {
    if (user.role === UserRole.PUSAT) {
      return branchId ? { branchId } : {};
    }

    return {
      branchId: this.requireBranchId(user),
    };
  }

  private transactionBranchWhere(
    user: AuthUser,
    branchId?: string,
  ): Prisma.StockTransactionWhereInput {
    if (user.role === UserRole.PUSAT) {
      return branchId ? { branchId } : {};
    }

    return {
      branchId: this.requireBranchId(user),
    };
  }

  private requireBranchId(user: AuthUser) {
    if (!user.branchId) {
      throw new Error("User branch not found");
    }

    return user.branchId;
  }

  private formatWorksheet(worksheet: ExcelJS.Worksheet) {
    worksheet.getRow(1).font = {
      bold: true,
    };
    worksheet.getRow(1).alignment = {
      vertical: "middle",
    };
    worksheet.views = [{ state: "frozen", ySplit: 1 }];
    worksheet.autoFilter = {
      from: {
        row: 1,
        column: 1,
      },
      to: {
        row: 1,
        column: worksheet.columnCount,
      },
    };
  }

  private toNumber(value: Prisma.Decimal) {
    return Number(value.toString());
  }
}
