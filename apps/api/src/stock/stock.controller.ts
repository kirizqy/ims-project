import {
  Body,
  Controller,
  Get,
  Post,
  Query,
  UseGuards,
} from "@nestjs/common";
import {
  ApiBadRequestResponse,
  ApiBearerAuth,
  ApiCreatedResponse,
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
import { StockAdjustmentDto } from "./dto/stock-adjustment.dto";
import { StockMovementDto } from "./dto/stock-movement.dto";
import { StockTransactionQueryDto } from "./dto/stock-transaction-query.dto";
import { StockService } from "./stock.service";

@ApiTags("Stock")
@ApiBearerAuth()
@ApiUnauthorizedResponse({
  description: "Access token tidak valid atau tidak dikirim.",
})
@ApiForbiddenResponse({
  description: "Role tidak memiliki akses ke resource ini.",
})
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller("stock")
export class StockController {
  constructor(private readonly stockService: StockService) {}

  @Post("in")
  @Roles(UserRole.CABANG)
  @ApiOperation({
    summary: "Create stock in transaction",
  })
  @ApiCreatedResponse({
    description: "Stok masuk berhasil dicatat.",
  })
  @ApiBadRequestResponse({
    description: "Item tidak valid atau tidak aktif.",
  })
  stockIn(
    @Body() stockInDto: StockMovementDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.stockService.stockIn(stockInDto, user);
  }

  @Post("out")
  @Roles(UserRole.CABANG)
  @ApiOperation({
    summary: "Create stock out transaction",
  })
  @ApiCreatedResponse({
    description: "Stok keluar berhasil dicatat.",
  })
  @ApiBadRequestResponse({
    description: "Stok tidak cukup, item tidak valid, atau item tidak aktif.",
  })
  stockOut(
    @Body() stockOutDto: StockMovementDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.stockService.stockOut(stockOutDto, user);
  }

  @Post("adjustment")
  @Roles(UserRole.CABANG)
  @ApiOperation({
    summary: "Create stock adjustment transaction",
    description: "Adjustment menerima newStock sebagai nilai stok final.",
  })
  @ApiCreatedResponse({
    description: "Adjustment stok berhasil dicatat.",
  })
  @ApiBadRequestResponse({
    description: "Item tidak valid atau tidak aktif.",
  })
  adjustment(
    @Body() stockAdjustmentDto: StockAdjustmentDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.stockService.adjustment(stockAdjustmentDto, user);
  }

  @Get("transactions")
  @Roles(UserRole.PUSAT, UserRole.CABANG)
  @ApiOperation({
    summary: "List stock transactions",
  })
  @ApiOkResponse({
    description: "Daftar transaksi stok dengan metadata pagination.",
  })
  findTransactions(
    @Query() query: StockTransactionQueryDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.stockService.findTransactions(query, user);
  }
}
