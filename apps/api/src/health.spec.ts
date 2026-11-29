import { ServiceUnavailableException } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import { DatabaseService } from "./db/database.service";
import { HealthController } from "./health.controller";
import { StorageService } from "./storage/storage.service";

async function build(dbOk: boolean, s3Ok: boolean): Promise<HealthController> {
  const fail = (): Promise<void> => Promise.reject(new Error("down"));
  const ok = (): Promise<void> => Promise.resolve();
  const moduleRef = await Test.createTestingModule({
    controllers: [HealthController],
    providers: [
      { provide: DatabaseService, useValue: { ping: dbOk ? ok : fail } },
      { provide: StorageService, useValue: { ping: s3Ok ? ok : fail } },
    ],
  }).compile();
  return moduleRef.get(HealthController);
}

describe("HealthController", () => {
  it("responde ok con db y s3 ok", async () => {
    const res = await (await build(true, true)).check();
    expect(res).toMatchObject({ status: "ok", db: "ok", s3: "ok" });
  });

  it("responde 503 con detalle si s3 falla", async () => {
    const controller = await build(true, false);
    const err: unknown = await controller.check().catch((e: unknown) => e);
    expect(err).toBeInstanceOf(ServiceUnavailableException);
    expect((err as ServiceUnavailableException).getResponse()).toMatchObject({
      status: "error",
      db: "ok",
      s3: "error",
    });
  });
});
