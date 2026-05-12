import { ValidationPipe } from "@nestjs/common";
import { NestFactory } from "@nestjs/core";
import { DocumentBuilder, SwaggerModule } from "@nestjs/swagger";
import { AppModule } from "./app.module";

const localCorsOrigins = [
  "http://localhost:3000",
  "http://127.0.0.1:3000",
  "http://localhost:3001",
  "http://127.0.0.1:3001",
];

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  const port = Number(process.env.PORT ?? 4000);

  app.useGlobalPipes(
    new ValidationPipe({
      forbidNonWhitelisted: true,
      transform: true,
      whitelist: true,
    }),
  );

  app.enableCors({
    origin: resolveCorsOrigin(),
  });

  const swaggerConfig = new DocumentBuilder()
    .setTitle("Inventory API")
    .setDescription("OpenAPI documentation for Inventory System API")
    .setVersion("0.1.0")
    .addBearerAuth()
    .build();
  const swaggerDocument = SwaggerModule.createDocument(app, swaggerConfig);
  SwaggerModule.setup("docs", app, swaggerDocument);

  await app.listen(port);
}

void bootstrap();

function resolveCorsOrigin() {
  const configuredOrigins = (process.env.CORS_ORIGIN ?? "")
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean);

  if (configuredOrigins.includes("*")) {
    return true;
  }

  if (configuredOrigins.length === 0) {
    return localCorsOrigins;
  }

  const shouldAddLocalFallback = configuredOrigins.some((origin) =>
    /^http:\/\/(localhost|127\.0\.0\.1):\d+$/.test(origin),
  );

  if (!shouldAddLocalFallback) {
    return configuredOrigins;
  }

  return Array.from(new Set([...configuredOrigins, ...localCorsOrigins]));
}
