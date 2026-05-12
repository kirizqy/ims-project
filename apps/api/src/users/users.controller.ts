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
import { CreateUserDto } from "./dto/create-user.dto";
import { UpdateUserDto } from "./dto/update-user.dto";
import { UserQueryDto } from "./dto/user-query.dto";
import { UsersService } from "./users.service";

@ApiTags("Users")
@ApiBearerAuth()
@ApiUnauthorizedResponse({
  description: "Access token tidak valid atau tidak dikirim.",
})
@ApiForbiddenResponse({
  description: "Role tidak memiliki akses ke resource ini.",
})
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.PUSAT)
@Controller("users")
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get()
  @ApiOperation({
    summary: "List users",
  })
  @ApiOkResponse({
    description: "Daftar user cabang dengan metadata pagination.",
  })
  findAll(@Query() query: UserQueryDto) {
    return this.usersService.findAll(query);
  }

  @Get(":id")
  @ApiOperation({
    summary: "Get user detail",
  })
  @ApiOkResponse({
    description: "Detail user tanpa password.",
  })
  findOne(@Param("id") id: string) {
    return this.usersService.findOne(id);
  }

  @Post()
  @ApiOperation({
    summary: "Create user",
  })
  @ApiCreatedResponse({
    description: "User berhasil dibuat.",
  })
  create(@Body() createUserDto: CreateUserDto) {
    return this.usersService.create(createUserDto);
  }

  @Patch(":id")
  @ApiOperation({
    summary: "Update user",
  })
  @ApiOkResponse({
    description: "User berhasil diupdate.",
  })
  update(
    @Param("id") id: string,
    @Body() updateUserDto: UpdateUserDto,
    @CurrentUser("id") currentUserId: string,
  ) {
    return this.usersService.update(id, updateUserDto, currentUserId);
  }

  @Delete(":id")
  @ApiOperation({
    summary: "Deactivate user",
  })
  @ApiOkResponse({
    description: "User berhasil dinonaktifkan.",
  })
  remove(
    @Param("id") id: string,
    @CurrentUser("id") currentUserId: string,
  ) {
    return this.usersService.remove(id, currentUserId);
  }
}
