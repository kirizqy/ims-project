import { Controller, Get, Query, UseGuards } from "@nestjs/common";
import {
  ApiBearerAuth,
  ApiForbiddenResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
  ApiUnauthorizedResponse,
} from "@nestjs/swagger";
import { UserRole } from "@prisma/client";
import { CurrentUser } from "../auth/decorators/current-user.decorator";
import { Roles } from "../auth/decorators/roles.decorator";
import { JwtAuthGuard } from "../auth/guards/jwt-auth.guard";
import { RolesGuard } from "../auth/guards/roles.guard";
import { AuthUser } from "../auth/types/auth-user.type";
import { AnalyticsService } from "./analytics.service";
import { StockAnalyticsQueryDto } from "./dto/stock-analytics-query.dto";

@ApiTags("Analytics")
@ApiBearerAuth()
@ApiUnauthorizedResponse({
  description: "Access token tidak valid atau tidak dikirim.",
})
@ApiForbiddenResponse({
  description: "Role tidak memiliki akses ke resource ini.",
})
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller("analytics")
export class AnalyticsController {
  constructor(private readonly analyticsService: AnalyticsService) {}

  @Get("stock")
  @Roles(UserRole.PUSAT, UserRole.CABANG)
  @ApiOperation({
    summary: "Get stock analytics for active items",
  })
  @ApiOkResponse({
    description: "Analitik stok item aktif berdasarkan transaksi OUT.",
  })
  getStockAnalytics(
    @Query() query: StockAnalyticsQueryDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.analyticsService.getStockAnalytics(query, user);
  }
}
