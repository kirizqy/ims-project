import * as bcrypt from "bcrypt";
import { PrismaClient, Status, UserRole } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  const password = await bcrypt.hash("password123", 10);
  const pusatBranch = await prisma.branch.upsert({
    where: {
      code: "PUSAT",
    },
    update: {
      name: "Pusat",
      status: Status.ACTIVE,
    },
    create: {
      code: "PUSAT",
      name: "Pusat",
      status: Status.ACTIVE,
    },
  });

  await prisma.user.upsert({
    where: {
      email: "admin@example.com",
    },
    update: {
      role: UserRole.PUSAT,
      status: Status.ACTIVE,
      branchId: pusatBranch.id,
    },
    create: {
      name: "Admin Pusat",
      email: "admin@example.com",
      password,
      role: UserRole.PUSAT,
      status: Status.ACTIVE,
      branchId: pusatBranch.id,
    },
  });
}

main()
  .catch((error: unknown) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
