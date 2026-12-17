import type { INestApplication } from "@nestjs/common";
import type { NestExpressApplication } from "@nestjs/platform-express";
import type { Env } from "./config/env";

/** Configuración común de HTTP (main y e2e): límite de cuerpo y CORS. */
export function configureApp(app: INestApplication, env: Env): void {
  (app as NestExpressApplication).useBodyParser("json", { limit: env.bodyLimit });
  if (env.corsOrigins.length > 0)
    app.enableCors({
      origin: env.corsOrigins,
      methods: ["GET", "POST", "PATCH", "DELETE", "OPTIONS"],
    });
}
