import { Body, Controller, HttpCode, HttpStatus, Post } from "@nestjs/common";
import {
  ApiBadRequestResponse,
  ApiBody,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
  ApiUnauthorizedResponse,
} from "@nestjs/swagger";
import { AuthService } from "./auth.service";
import { LoginDto } from "./dto/login.dto";
import { LoginResponseDto } from "./dto/login-response.dto";

@ApiTags("Auth")
@Controller("auth")
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post("login")
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: "Login user aktif",
  })
  @ApiBody({
    type: LoginDto,
  })
  @ApiOkResponse({
    description: "JWT access token dan data user tanpa password.",
    type: LoginResponseDto,
  })
  @ApiBadRequestResponse({
    description: "Payload login tidak valid.",
  })
  @ApiUnauthorizedResponse({
    description: "Email/password salah atau user tidak aktif.",
  })
  login(@Body() loginDto: LoginDto) {
    return this.authService.login(loginDto);
  }
}

