import { Module } from "@nestjs/common";
import { APP_FILTER, APP_GUARD } from "@nestjs/core";
import { ThrottlerGuard, ThrottlerModule } from "@nestjs/throttler";
import { AllExceptionsFilter } from "./common/all-exceptions.filter";
import { ENV, loadEnv } from "./config/env";
import { DevUserGuard } from "./auth/current-user";
import { DesignsController } from "./designs/designs.controller";
import { DesignsService } from "./designs/designs.service";
import { PrismaService } from "./prisma/prisma.service";
import { DatabaseService } from "./db/database.service";
import { HealthController } from "./health.controller";
import { S3StorageService } from "./storage/s3-storage.service";
import { StorageService } from "./storage/storage.service";

@Module({
  imports: [
    // Límite por IP configurable (RATE_LIMIT_MAX cada RATE_LIMIT_TTL_MS).
    ThrottlerModule.forRootAsync({
      useFactory: () => {
        const { rateLimit } = loadEnv();
        return [{ ttl: rateLimit.ttlMs, limit: rateLimit.max }];
      },
    }),
  ],
  controllers: [HealthController, DesignsController],
  providers: [
    // loadEnv lanza si falta una variable requerida: la api no arranca.
    { provide: ENV, useFactory: () => loadEnv() },
    { provide: APP_GUARD, useClass: ThrottlerGuard },
    { provide: APP_FILTER, useClass: AllExceptionsFilter },
    DatabaseService,
    PrismaService,
    DevUserGuard,
    DesignsService,
    { provide: StorageService, useClass: S3StorageService },
  ],
})
export class AppModule {}
