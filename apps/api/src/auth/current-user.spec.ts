import { UnauthorizedException, type ExecutionContext } from "@nestjs/common";
import { DEFAULT_DEV_USER, loadEnv } from "../config/env";
import { DevUserGuard, type AuthedRequest } from "./current-user";

const base = {
  DATABASE_URL: "postgresql://u:p@localhost:5432/db",
  S3_ENDPOINT: "http://localhost:9000",
  S3_REGION: "us-east-1",
  S3_BUCKET: "b",
  S3_ACCESS_KEY_ID: "k",
  S3_SECRET_ACCESS_KEY: "s",
};
const ctx = (req: AuthedRequest) =>
  ({ switchToHttp: () => ({ getRequest: () => req }) }) as unknown as ExecutionContext;

describe("DevUserGuard", () => {
  it("sin DEV_FIXED_USER responde 401 y no asigna usuario", () => {
    const req = {} as AuthedRequest;
    const guard = new DevUserGuard(loadEnv(base));
    expect(() => guard.canActivate(ctx(req))).toThrow(UnauthorizedException);
    expect(req.user).toBeUndefined();
  });

  it("con DEV_FIXED_USER=1 inyecta el usuario fijo", () => {
    const req = {} as AuthedRequest;
    const guard = new DevUserGuard(loadEnv({ ...base, DEV_FIXED_USER: "1" }));
    expect(guard.canActivate(ctx(req))).toBe(true);
    expect(req.user).toEqual({ id: DEFAULT_DEV_USER.id });
  });

  it("con DEV_FIXED_USER=1 en producción la configuración ni siquiera carga", () => {
    expect(() => loadEnv({ ...base, DEV_FIXED_USER: "1", NODE_ENV: "production" })).toThrow();
  });
});
