import { Controller, Get, UseGuards } from "@nestjs/common";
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
import { DashboardService } from "./dashboard.service";

@ApiTags("Dashboard")
@ApiBearerAuth()
@ApiUnauthorizedResponse({
  description: "Access token tidak valid atau tidak dikirim.",
})
@ApiForbiddenResponse({
  description: "Role tidak memiliki akses ke resource ini.",
})
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller("dashboard")
export class DashboardController {
  constructor(private readonly dashboardService: DashboardService) {}

  @Get("summary")
  @Roles(UserRole.PUSAT, UserRole.CABANG)
  @ApiOperation({
    summary: "Get inventory dashboard summary",
  })
  @ApiOkResponse({
    description: "Ringkasan inventory, transaksi terbaru, dan daftar low stock.",
  })
  getSummary(@CurrentUser() user: AuthUser) {
    return this.dashboardService.getSummary(user);
  }
}
