import { Controller, Get, ServiceUnavailableException } from "@nestjs/common";
import { SkipThrottle } from "@nestjs/throttler";
import { APP_NAME, type HealthResponse, type ServiceStatus } from "@shirtstudio/shared";
import { DatabaseService } from "./db/database.service";
import { StorageService } from "./storage/storage.service";

async function probe(fn: () => Promise<void>): Promise<ServiceStatus> {
  try {
    await fn();
    return "ok";
  } catch {
    return "error";
  }
}

@SkipThrottle()
@Controller("health")
export class HealthController {
  constructor(
    private readonly db: DatabaseService,
    private readonly storage: StorageService,
  ) {}

  @Get()
  async check(): Promise<HealthResponse> {
    const [db, s3] = await Promise.all([
      probe(() => this.db.ping()),
      probe(() => this.storage.ping()),
    ]);
    const body: HealthResponse = {
      status: db === "ok" && s3 === "ok" ? "ok" : "error",
      service: `${APP_NAME}-api`,
      timestamp: new Date().toISOString(),
      db,
      s3,
    };
    if (body.status === "error") throw new ServiceUnavailableException(body);
    return body;
  }
}
