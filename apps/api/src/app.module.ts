import { Module } from "@nestjs/common";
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
  controllers: [HealthController, DesignsController],
  providers: [
    // loadEnv lanza si falta una variable requerida: la api no arranca.
    { provide: ENV, useFactory: () => loadEnv() },
    DatabaseService,
    PrismaService,
    DevUserGuard,
    DesignsService,
    { provide: StorageService, useClass: S3StorageService },
  ],
})
export class AppModule {}
