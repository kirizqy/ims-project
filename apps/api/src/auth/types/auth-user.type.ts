import { Status, UserRole } from "@prisma/client";

export type AuthUser = {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  status: Status;
  branchId: string | null;
  branch?: {
    id: string;
    code: string;
    name: string;
    phone: string | null;
    address: string | null;
    status: Status;
  } | null;
  createdAt: Date;
  updatedAt: Date;
};

export type JwtPayload = {
  sub: string;
  email: string;
  role: UserRole;
};
