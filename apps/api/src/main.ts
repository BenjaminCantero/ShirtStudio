import "reflect-metadata";
import { NestFactory } from "@nestjs/core";
import { AppModule } from "./app.module";
import { ENV, type Env } from "./config/env";

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create(AppModule);
  const env = app.get<Env>(ENV);
  if (env.corsOrigins.length > 0) app.enableCors({ origin: env.corsOrigins });
  await app.listen(env.apiPort, "0.0.0.0");
}

void bootstrap();
