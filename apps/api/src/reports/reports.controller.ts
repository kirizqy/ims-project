import { Controller, Get, Query, Res, UseGuards } from "@nestjs/common";
import {
  ApiBearerAuth,
  ApiForbiddenResponse,
  ApiOkResponse,
  ApiOperation,
  ApiProduces,
  ApiTags,
  ApiUnauthorizedResponse,
} from "@nestjs/swagger";
import { UserRole } from "@prisma/client";
import { Response } from "express";
import { CurrentUser } from "../auth/decorators/current-user.decorator";
import { Roles } from "../auth/decorators/roles.decorator";
import { JwtAuthGuard } from "../auth/guards/jwt-auth.guard";
import { RolesGuard } from "../auth/guards/roles.guard";
import { AuthUser } from "../auth/types/auth-user.type";
import { StockTransactionsReportQueryDto } from "./dto/stock-transactions-report-query.dto";
import { ReportsService } from "./reports.service";

const EXCEL_CONTENT_TYPE =
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";

@ApiTags("Reports")
@ApiBearerAuth()
@ApiUnauthorizedResponse({
  description: "Access token tidak valid atau tidak dikirim.",
})
@ApiForbiddenResponse({
  description: "Role tidak memiliki akses ke resource ini.",
})
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller("reports")
export class ReportsController {
  constructor(private readonly reportsService: ReportsService) {}

  @Get("current-stock")
  @Roles(UserRole.PUSAT, UserRole.CABANG)
  @ApiOperation({
    summary: "Preview current stock report",
  })
  @ApiOkResponse({
    description: "Data laporan current stock.",
  })
  getCurrentStockReport(
    @Query("branchId") branchId: string | undefined,
    @CurrentUser() user: AuthUser,
  ) {
    return this.reportsService.getCurrentStockReport(user, branchId);
  }

  @Get("stock-transactions")
  @Roles(UserRole.PUSAT, UserRole.CABANG)
  @ApiOperation({
    summary: "Preview stock transactions report",
  })
  @ApiOkResponse({
    description: "Data laporan transaksi stok.",
  })
  getStockTransactionsReport(
    @Query() query: StockTransactionsReportQueryDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.reportsService.getStockTransactionsReport(query, user);
  }

  @Get("current-stock/export-excel")
  @Roles(UserRole.PUSAT, UserRole.CABANG)
  @ApiOperation({
    summary: "Export current stock report to Excel",
  })
  @ApiProduces(EXCEL_CONTENT_TYPE)
  async exportCurrentStockReport(
    @Query("branchId") branchId: string | undefined,
    @CurrentUser() user: AuthUser,
    @Res() response: Response,
  ) {
    const buffer = await this.reportsService.buildCurrentStockWorkbook(
      user,
      branchId,
    );

    this.sendExcel(
      response,
      Buffer.from(buffer),
      "current-stock-report.xlsx",
    );
  }

  @Get("stock-transactions/export-excel")
  @Roles(UserRole.PUSAT, UserRole.CABANG)
  @ApiOperation({
    summary: "Export stock transactions report to Excel",
  })
  @ApiProduces(EXCEL_CONTENT_TYPE)
  async exportStockTransactionsReport(
    @Query() query: StockTransactionsReportQueryDto,
    @CurrentUser() user: AuthUser,
    @Res() response: Response,
  ) {
    const buffer =
      await this.reportsService.buildStockTransactionsWorkbook(query, user);

    this.sendExcel(
      response,
      Buffer.from(buffer),
      "stock-transactions-report.xlsx",
    );
  }

  private sendExcel(response: Response, buffer: Buffer, filename: string) {
    response.setHeader("Content-Type", EXCEL_CONTENT_TYPE);
    response.setHeader(
      "Content-Disposition",
      `attachment; filename="${filename}"`,
    );
    response.send(buffer);
  }
}
