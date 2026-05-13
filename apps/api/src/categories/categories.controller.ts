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
import { CategoriesService } from "./categories.service";
import { CategoryQueryDto } from "./dto/category-query.dto";
import { CreateCategoryDto } from "./dto/create-category.dto";
import { UpdateCategoryDto } from "./dto/update-category.dto";

@ApiTags("Categories")
@ApiBearerAuth()
@ApiUnauthorizedResponse({
  description: "Access token tidak valid atau tidak dikirim.",
})
@ApiForbiddenResponse({
  description: "Role tidak memiliki akses ke resource ini.",
})
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller("categories")
export class CategoriesController {
  constructor(private readonly categoriesService: CategoriesService) {}

  @Get()
  @Roles(UserRole.PUSAT, UserRole.CABANG)
  @ApiOperation({
    summary: "List categories",
  })
  @ApiOkResponse({
    description: "Daftar kategori dengan metadata pagination.",
  })
  findAll(@Query() query: CategoryQueryDto, @CurrentUser() user: AuthUser) {
    return this.categoriesService.findAll(query, user);
  }

  @Post()
  @Roles(UserRole.CABANG)
  @ApiOperation({
    summary: "Create category",
  })
  @ApiCreatedResponse({
    description: "Kategori berhasil dibuat.",
  })
  create(
    @Body() createCategoryDto: CreateCategoryDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.categoriesService.create(createCategoryDto, user);
  }

  @Patch(":id")
  @Roles(UserRole.CABANG)
  @ApiOperation({
    summary: "Update category",
  })
  @ApiOkResponse({
    description: "Kategori berhasil diupdate.",
  })
  update(
    @Param("id") id: string,
    @Body() updateCategoryDto: UpdateCategoryDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.categoriesService.update(id, updateCategoryDto, user);
  }

  @Delete(":id")
  @Roles(UserRole.CABANG)
  @ApiOperation({
    summary: "Delete category",
  })
  @ApiOkResponse({
    description: "Kategori berhasil dihapus.",
  })
  remove(@Param("id") id: string, @CurrentUser() user: AuthUser) {
    return this.categoriesService.remove(id, user);
  }
}
