import "reflect-metadata";
import { NestFactory } from "@nestjs/core";
import { AppModule } from "./app.module.js";
import { loadPepperEnv } from "./load-pepper-env.js";
import { pepperFromEnv } from "./pepper.js";
import { PinExceptionFilter } from "./records/pin-exception.filter.js";
import { setupSwagger } from "./swagger.js";

export async function createApp() {
  loadPepperEnv();
  pepperFromEnv();
  const app = await NestFactory.create(AppModule, { logger: ["error", "warn"] });
  app.useGlobalFilters(new PinExceptionFilter());
  setupSwagger(app);
  return app;
}
