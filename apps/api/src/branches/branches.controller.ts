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
import { BranchesService } from "./branches.service";

@ApiTags("Branches")
@ApiBearerAuth()
@ApiUnauthorizedResponse({
  description: "Access token tidak valid atau tidak dikirim.",
})
@ApiForbiddenResponse({
  description: "Role tidak memiliki akses ke resource ini.",
})
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller("branches")
export class BranchesController {
  constructor(private readonly branchesService: BranchesService) {}

  @Get()
  @Roles(UserRole.PUSAT, UserRole.CABANG)
  @ApiOperation({
    summary: "List branches",
  })
  @ApiOkResponse({
    description: "PUSAT melihat semua cabang, CABANG hanya cabangnya sendiri.",
  })
  findAll(@CurrentUser() user: AuthUser) {
    return this.branchesService.findAll(user);
  }

  @Get("me")
  @Roles(UserRole.PUSAT, UserRole.CABANG)
  @ApiOperation({
    summary: "Get current user's branch",
  })
  @ApiOkResponse({
    description: "Detail cabang user login.",
  })
  findMe(@CurrentUser() user: AuthUser) {
    return this.branchesService.findMe(user);
  }
}
