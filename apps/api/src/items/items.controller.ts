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
  ApiConflictResponse,
  ApiCreatedResponse,
  ApiForbiddenResponse,
  ApiNotFoundResponse,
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
import { CreateItemDto } from "./dto/create-item.dto";
import { ItemQueryDto } from "./dto/item-query.dto";
import { UpdateItemDto } from "./dto/update-item.dto";
import { ItemsService } from "./items.service";

@ApiTags("Items")
@ApiBearerAuth()
@ApiUnauthorizedResponse({
  description: "Access token tidak valid atau tidak dikirim.",
})
@ApiForbiddenResponse({
  description: "Role tidak memiliki akses ke resource ini.",
})
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller("items")
export class ItemsController {
  constructor(private readonly itemsService: ItemsService) {}

  @Get()
  @Roles(UserRole.PUSAT, UserRole.CABANG)
  @ApiOperation({
    summary: "List items with search, filter, and pagination",
  })
  @ApiOkResponse({
    description: "Daftar item dengan metadata pagination.",
  })
  findAll(@Query() query: ItemQueryDto, @CurrentUser() user: AuthUser) {
    return this.itemsService.findAll(query, user);
  }

  @Get(":id")
  @Roles(UserRole.PUSAT, UserRole.CABANG)
  @ApiOperation({
    summary: "Get item by id",
  })
  @ApiOkResponse({
    description: "Detail item.",
  })
  @ApiNotFoundResponse({
    description: "Item tidak ditemukan.",
  })
  findOne(@Param("id") id: string, @CurrentUser() user: AuthUser) {
    return this.itemsService.findOne(id, user);
  }

  @Post()
  @Roles(UserRole.CABANG)
  @ApiOperation({
    summary: "Create item",
  })
  @ApiCreatedResponse({
    description: "Item berhasil dibuat.",
  })
  @ApiConflictResponse({
    description: "Code item sudah digunakan.",
  })
  create(@Body() createItemDto: CreateItemDto, @CurrentUser() user: AuthUser) {
    return this.itemsService.create(createItemDto, user);
  }

  @Patch(":id")
  @Roles(UserRole.CABANG)
  @ApiOperation({
    summary: "Update item",
  })
  @ApiOkResponse({
    description: "Item berhasil diupdate.",
  })
  @ApiNotFoundResponse({
    description: "Item tidak ditemukan.",
  })
  @ApiConflictResponse({
    description: "Code item sudah digunakan.",
  })
  update(
    @Param("id") id: string,
    @Body() updateItemDto: UpdateItemDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.itemsService.update(id, updateItemDto, user);
  }

  @Delete(":id")
  @Roles(UserRole.CABANG)
  @ApiOperation({
    summary: "Soft delete item",
    description: "Delete item tidak hard delete, hanya mengubah status menjadi INACTIVE.",
  })
  @ApiOkResponse({
    description: "Item berhasil dinonaktifkan.",
  })
  @ApiNotFoundResponse({
    description: "Item tidak ditemukan.",
  })
  remove(@Param("id") id: string, @CurrentUser() user: AuthUser) {
    return this.itemsService.remove(id, user);
  }
}
