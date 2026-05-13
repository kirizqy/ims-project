import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from "@nestjs/common";
import {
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
import { CreateSupplierDto } from "./dto/create-supplier.dto";
import { SupplierQueryDto } from "./dto/supplier-query.dto";
import { UpdateSupplierDto } from "./dto/update-supplier.dto";
import { SuppliersService } from "./suppliers.service";

@ApiTags("Suppliers")
@ApiBearerAuth()
@ApiUnauthorizedResponse({
  description: "Access token tidak valid atau tidak dikirim.",
})
@ApiForbiddenResponse({
  description: "Role tidak memiliki akses ke resource ini.",
})
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller("suppliers")
export class SuppliersController {
  constructor(private readonly suppliersService: SuppliersService) {}

  @Get()
  @Roles(UserRole.PUSAT, UserRole.CABANG)
  @ApiOperation({
    summary: "List suppliers",
  })
  @ApiOkResponse({
    description: "Daftar supplier dengan metadata pagination.",
  })
  findAll(@Query() query: SupplierQueryDto, @CurrentUser() user: AuthUser) {
    return this.suppliersService.findAll(query, user);
  }

  @Post()
  @Roles(UserRole.CABANG)
  @ApiOperation({
    summary: "Create supplier",
  })
  @ApiCreatedResponse({
    description: "Supplier berhasil dibuat.",
  })
  create(
    @Body() createSupplierDto: CreateSupplierDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.suppliersService.create(createSupplierDto, user);
  }

  @Patch(":id")
  @Roles(UserRole.CABANG)
  @ApiOperation({
    summary: "Update supplier",
  })
  @ApiOkResponse({
    description: "Supplier berhasil diupdate.",
  })
  update(
    @Param("id") id: string,
    @Body() updateSupplierDto: UpdateSupplierDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.suppliersService.update(id, updateSupplierDto, user);
  }

  @Delete(":id")
  @Roles(UserRole.CABANG)
  @ApiOperation({
    summary: "Delete supplier",
  })
  @ApiOkResponse({
    description: "Supplier berhasil dihapus.",
  })
  remove(@Param("id") id: string, @CurrentUser() user: AuthUser) {
    return this.suppliersService.remove(id, user);
  }
}
