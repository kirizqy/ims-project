import { INestApplication, ValidationPipe } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import { Status, StockTransactionType, UserRole } from "@prisma/client";
import * as bcrypt from "bcrypt";
import type { Server } from "node:http";
import request from "supertest";
import { AppModule } from "../src/app.module";
import { PrismaService } from "../src/prisma/prisma.service";

type LoginResponse = {
  accessToken: string;
  user: {
    id: string;
    email: string;
    role: UserRole;
  };
};

type CategoryResponse = {
  id: string;
  name: string;
};

type SupplierResponse = {
  id: string;
  name: string;
};

type ItemResponse = {
  id: string;
  code: string;
  name: string;
  currentStock: DecimalJson;
};

type PaginatedItemsResponse = {
  data: ItemResponse[];
};

type StockTransactionResponse = {
  id: string;
  transactionCode: string;
  type: StockTransactionType;
  quantity: DecimalJson;
  stockBefore: DecimalJson;
  stockAfter: DecimalJson;
  itemId: string;
};

type PaginatedStockTransactionsResponse = {
  data: StockTransactionResponse[];
};

type DecimalJson = string | number;

const password = "password123";
const adminEmail = "branch-admin-e2e@example.com";
const viewerEmail = "viewer-e2e@example.com";

describe("Inventory API flow (e2e)", () => {
  let app: INestApplication;
  let server: Server;
  let prisma: PrismaService;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleRef.createNestApplication();
    app.useGlobalPipes(
      new ValidationPipe({
        forbidNonWhitelisted: true,
        transform: true,
        whitelist: true,
      }),
    );

    await app.init();

    server = app.getHttpServer() as Server;
    prisma = app.get(PrismaService);

    await resetDatabase(prisma);
    await seedUsers(prisma);
  });

  afterAll(async () => {
    if (prisma) {
      await resetDatabase(prisma);
    }

    if (app) {
      await app.close();
    }
  });

  it("menjalankan flow stok utama dan validasi akses viewer", async () => {
    const unique = Date.now().toString(36);
    const adminToken = await login(adminEmail);

    const categoryResponse = await request(server)
      .post("/categories")
      .set("Authorization", bearer(adminToken))
      .send({
        name: `E2E Category ${unique}`,
      })
      .expect(201);
    const category = categoryResponse.body as CategoryResponse;

    const supplierResponse = await request(server)
      .post("/suppliers")
      .set("Authorization", bearer(adminToken))
      .send({
        name: `E2E Supplier ${unique}`,
        phone: "081234567890",
        address: "Gudang test",
      })
      .expect(201);
    const supplier = supplierResponse.body as SupplierResponse;

    const itemCode = `E2E-${unique}`;
    const itemResponse = await request(server)
      .post("/items")
      .set("Authorization", bearer(adminToken))
      .send({
        code: itemCode,
        name: `E2E Item ${unique}`,
        categoryId: category.id,
        supplierId: supplier.id,
        unit: "pcs",
        currentStock: 0,
        minimumStock: 10,
      })
      .expect(201);
    const item = itemResponse.body as ItemResponse;

    const stockInResponse = await request(server)
      .post("/stock/in")
      .set("Authorization", bearer(adminToken))
      .send({
        itemId: item.id,
        quantity: 100,
        transactionDate: "2026-05-13T00:00:00.000Z",
        sourceOrDestination: supplier.name,
        notes: "E2E stock in",
      })
      .expect(201);
    const stockIn = stockInResponse.body as StockTransactionResponse;

    expect(stockIn.type).toBe(StockTransactionType.IN);
    expect(toNumber(stockIn.stockBefore)).toBe(0);
    expect(toNumber(stockIn.stockAfter)).toBe(100);

    const stockOutResponse = await request(server)
      .post("/stock/out")
      .set("Authorization", bearer(adminToken))
      .send({
        itemId: item.id,
        quantity: 30,
        transactionDate: "2026-05-13T01:00:00.000Z",
        sourceOrDestination: "Outlet test",
        notes: "E2E stock out",
      })
      .expect(201);
    const stockOut = stockOutResponse.body as StockTransactionResponse;

    expect(stockOut.type).toBe(StockTransactionType.OUT);
    expect(toNumber(stockOut.stockBefore)).toBe(100);
    expect(toNumber(stockOut.stockAfter)).toBe(70);

    await expectItemStock(item.id, adminToken, 70);

    await request(server)
      .patch(`/items/${item.id}`)
      .set("Authorization", bearer(adminToken))
      .send({
        currentStock: 999,
      })
      .expect(400);

    await expectItemStock(item.id, adminToken, 70);

    await request(server)
      .post("/stock/out")
      .set("Authorization", bearer(adminToken))
      .send({
        itemId: item.id,
        quantity: 1000,
        transactionDate: "2026-05-13T02:00:00.000Z",
      })
      .expect(400);

    await expectItemStock(item.id, adminToken, 70);

    const transactionsResponse = await request(server)
      .get("/stock/transactions")
      .query({
        itemId: item.id,
        limit: 10,
      })
      .set("Authorization", bearer(adminToken))
      .expect(200);
    const transactions = transactionsResponse.body as PaginatedStockTransactionsResponse;

    expect(transactions.data).toHaveLength(2);
    expectTransaction(transactions.data, StockTransactionType.IN, 100, 0, 100);
    expectTransaction(transactions.data, StockTransactionType.OUT, 30, 100, 70);

    const viewerToken = await login(viewerEmail);

    const viewerItemsResponse = await request(server)
      .get("/items")
      .query({
        search: itemCode,
      })
      .set("Authorization", bearer(viewerToken))
      .expect(200);
    const viewerItems = viewerItemsResponse.body as PaginatedItemsResponse;

    expect(viewerItems.data.some((viewerItem) => viewerItem.id === item.id)).toBe(true);

    await request(server)
      .post("/stock/in")
      .set("Authorization", bearer(viewerToken))
      .send({
        itemId: item.id,
        quantity: 1,
        transactionDate: "2026-05-13T03:00:00.000Z",
      })
      .expect(403);
  });

  async function login(email: string) {
    const response = await request(server)
      .post("/auth/login")
      .send({
        email,
        password,
      })
      .expect(200);
    const body = response.body as LoginResponse;

    expect(body.accessToken).toEqual(expect.any(String));

    return body.accessToken;
  }

  async function expectItemStock(itemId: string, token: string, expectedStock: number) {
    const response = await request(server)
      .get(`/items/${itemId}`)
      .set("Authorization", bearer(token))
      .expect(200);
    const item = response.body as ItemResponse;

    expect(toNumber(item.currentStock)).toBe(expectedStock);
  }
});

async function resetDatabase(prisma: PrismaService) {
  await prisma.$transaction([
    prisma.stockTransaction.deleteMany(),
    prisma.item.deleteMany(),
    prisma.category.deleteMany(),
    prisma.supplier.deleteMany(),
    prisma.user.deleteMany(),
    prisma.branch.deleteMany(),
  ]);
}

async function seedUsers(prisma: PrismaService) {
  const hashedPassword = await bcrypt.hash(password, 10);
  const branch = await prisma.branch.create({
    data: {
      code: "E2E-CABANG",
      name: "Cabang E2E",
      status: Status.ACTIVE,
    },
  });
  const pusatBranch = await prisma.branch.create({
    data: {
      code: "E2E-PUSAT",
      name: "Pusat E2E",
      status: Status.ACTIVE,
    },
  });

  await prisma.user.createMany({
    data: [
      {
        name: "Admin Cabang E2E",
        email: adminEmail,
        password: hashedPassword,
        role: UserRole.CABANG,
        status: Status.ACTIVE,
        branchId: branch.id,
      },
      {
        name: "Viewer Pusat E2E",
        email: viewerEmail,
        password: hashedPassword,
        role: UserRole.PUSAT,
        status: Status.ACTIVE,
        branchId: pusatBranch.id,
      },
    ],
  });
}

function bearer(token: string) {
  return `Bearer ${token}`;
}

function toNumber(value: DecimalJson) {
  return Number(value);
}

function expectTransaction(
  transactions: StockTransactionResponse[],
  type: StockTransactionType,
  quantity: number,
  stockBefore: number,
  stockAfter: number,
) {
  const transaction = transactions.find((item) => item.type === type);

  expect(transaction).toBeDefined();
  expect(toNumber(transaction?.quantity ?? 0)).toBe(quantity);
  expect(toNumber(transaction?.stockBefore ?? 0)).toBe(stockBefore);
  expect(toNumber(transaction?.stockAfter ?? 0)).toBe(stockAfter);
}
