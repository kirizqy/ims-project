import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import {
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
} from "class-validator";

export class CreateSupplierDto {
  @ApiProperty({
    example: "PT Sumber Makmur",
  })
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  name!: string;

  @ApiPropertyOptional({
    example: "081234567890",
    nullable: true,
  })
  @IsOptional()
  @IsString()
  @MaxLength(30)
  phone?: string | null;

  @ApiPropertyOptional({
    example: "Jl. Industri No. 1",
    nullable: true,
  })
  @IsOptional()
  @IsString()
  @MaxLength(255)
  address?: string | null;
}

