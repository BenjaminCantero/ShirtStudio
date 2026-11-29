import { Inject, Injectable, type OnModuleDestroy } from "@nestjs/common";
import { Pool } from "pg";
import { ENV, type Env } from "../config/env";

@Injectable()
export class DatabaseService implements OnModuleDestroy {
  private readonly pool: Pool;

  constructor(@Inject(ENV) env: Env) {
    this.pool = new Pool({ connectionString: env.databaseUrl, connectionTimeoutMillis: 3000 });
    // Evita que un cliente inactivo roto tumbe el proceso.
    this.pool.on("error", () => undefined);
  }

  /** SELECT 1; lanza si Postgres no responde. */
  async ping(): Promise<void> {
    await this.pool.query("SELECT 1");
  }

  async onModuleDestroy(): Promise<void> {
    await this.pool.end();
  }
}
