import { ApiProperty } from "@nestjs/swagger";
import { Status, UserRole } from "@prisma/client";

export class AuthUserDto {
  @ApiProperty()
  id!: string;

  @ApiProperty()
  name!: string;

  @ApiProperty({
    example: "admin@example.com",
  })
  email!: string;

  @ApiProperty({
    enum: UserRole,
    example: UserRole.PUSAT,
  })
  role!: UserRole;

  @ApiProperty({
    enum: Status,
    example: Status.ACTIVE,
  })
  status!: Status;

  @ApiProperty({
    nullable: true,
  })
  branchId!: string | null;

  @ApiProperty({
    format: "date-time",
  })
  createdAt!: Date;

  @ApiProperty({
    format: "date-time",
  })
  updatedAt!: Date;
}
