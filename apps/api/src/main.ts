import "reflect-metadata";
import { NestFactory } from "@nestjs/core";
import type { NestExpressApplication } from "@nestjs/platform-express";
import { AppModule } from "./app.module";
import { configureApp } from "./app.setup";
import { ENV, type Env } from "./config/env";

async function bootstrap(): Promise<void> {
  // bodyParser desactivado: el límite de tamaño lo fija configureApp.
  const app = await NestFactory.create<NestExpressApplication>(AppModule, { bodyParser: false });
  const env = app.get<Env>(ENV);
  configureApp(app, env);
  await app.listen(env.apiPort, "0.0.0.0");
}

void bootstrap();
