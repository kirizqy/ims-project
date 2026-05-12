import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import { Status } from "@prisma/client";
import { Type } from "class-transformer";
import {
  IsEnum,
  IsIn,
  IsInt,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  MaxLength,
  Min,
} from "class-validator";

const itemUnits = [
  "pcs",
  "box",
  "pack",
  "dus",
  "karton",
  "kg",
  "gram",
  "liter",
  "ml",
  "meter",
  "roll",
  "botol",
  "kaleng",
  "sachet",
  "set",
];

export class CreateItemDto {
  @ApiProperty({
    example: "ITEM-001",
  })
  @IsString()
  @IsNotEmpty()
  @MaxLength(50)
  code!: string;

  @ApiProperty({
    example: "Kertas A4",
  })
  @IsString()
  @IsNotEmpty()
  @MaxLength(150)
  name!: string;

  @ApiPropertyOptional({
    nullable: true,
  })
  @IsOptional()
  @IsString()
  categoryId?: string | null;

  @ApiPropertyOptional({
    nullable: true,
  })
  @IsOptional()
  @IsString()
  supplierId?: string | null;

  @ApiProperty({
    enum: itemUnits,
    example: "pcs",
  })
  @IsString()
  @IsNotEmpty()
  @IsIn(itemUnits)
  @MaxLength(30)
  unit!: string;

  @ApiPropertyOptional({
    default: 0,
    example: 0,
  })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  currentStock?: number;

  @ApiPropertyOptional({
    default: 0,
    example: 10,
  })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  minimumStock?: number;

  @ApiPropertyOptional({
    nullable: true,
    example: 30,
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  targetStockDays?: number | null;

  @ApiPropertyOptional({
    nullable: true,
    example: 7,
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  leadTimeDays?: number | null;

  @ApiPropertyOptional({
    nullable: true,
    example: 45000,
  })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  purchasePrice?: number | null;

  @ApiPropertyOptional({
    nullable: true,
    example: 55000,
  })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  sellingPrice?: number | null;

  @ApiPropertyOptional({
    enum: Status,
    default: Status.ACTIVE,
  })
  @IsOptional()
  @IsEnum(Status)
  status?: Status;
}
