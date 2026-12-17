import type { INestApplication } from "@nestjs/common";
import type { NestExpressApplication } from "@nestjs/platform-express";
import type { NextFunction, Request, Response } from "express";
import helmet from "helmet";
import type { Env } from "./config/env";

/** Configuración común de HTTP (main y e2e): helmet, límite de cuerpo y CORS acotado. */
export function configureApp(app: INestApplication, env: Env): void {
  const express = app as NestExpressApplication;
  express.use(helmet());
  // Si CORS_ORIGIN está vacío no se emiten cabeceras CORS (solo mismo origen).
  if (env.corsOrigins.length > 0)
    app.enableCors({
      origin: env.corsOrigins,
      methods: ["GET", "POST", "PATCH", "DELETE", "OPTIONS"],
    });
  express.useBodyParser("json", { limit: env.bodyLimit });
  // Errores del parser (413, JSON roto): respuesta JSON sin stack trace ni detalles internos.
  express.use((err: unknown, _req: Request, res: Response, next: NextFunction) => {
    const status =
      typeof err === "object" && err !== null && "status" in err && typeof err.status === "number"
        ? err.status
        : 500;
    if (status >= 500) return next(err);
    res.status(status).json({
      statusCode: status,
      message: status === 413 ? "Cuerpo demasiado grande" : "Solicitud inválida",
    });
  });
}
