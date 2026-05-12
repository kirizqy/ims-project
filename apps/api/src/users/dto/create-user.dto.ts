import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import { Status, UserRole } from "@prisma/client";
import {
  IsEmail,
  IsEnum,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
} from "class-validator";

export class CreateUserDto {
  @ApiProperty({
    example: "Operator Cabang",
  })
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  name!: string;

  @ApiProperty({
    example: "operator@example.com",
  })
  @IsEmail()
  @MaxLength(150)
  email!: string;

  @ApiProperty({
    minLength: 8,
    example: "password123",
  })
  @IsString()
  @MinLength(8)
  @MaxLength(72)
  password!: string;

  @ApiPropertyOptional({
    enum: UserRole,
    default: UserRole.CABANG,
  })
  @IsOptional()
  @IsEnum(UserRole)
  role?: UserRole;

  @ApiPropertyOptional({
    enum: Status,
    default: Status.ACTIVE,
  })
  @IsOptional()
  @IsEnum(Status)
  status?: Status;

  @ApiPropertyOptional({
    description: "Existing branch id. Optional when branchCode and branchName are provided.",
  })
  @IsOptional()
  @IsString()
  branchId?: string | null;

  @ApiPropertyOptional({
    example: "BDG-01",
  })
  @IsOptional()
  @IsString()
  @MaxLength(50)
  branchCode?: string | null;

  @ApiPropertyOptional({
    example: "Cabang Bandung",
  })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  branchName?: string | null;

  @ApiPropertyOptional({
    example: "081234567890",
  })
  @IsOptional()
  @IsString()
  @MaxLength(30)
  branchPhone?: string | null;

  @ApiPropertyOptional({
    example: "Jl. Cabang No. 1",
  })
  @IsOptional()
  @IsString()
  @MaxLength(255)
  branchAddress?: string | null;
}
