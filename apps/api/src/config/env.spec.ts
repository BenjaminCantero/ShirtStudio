import { loadEnv } from "./env";

const valid = {
  DATABASE_URL: "postgresql://u:p@localhost:5432/db",
  S3_ENDPOINT: "http://localhost:9000",
  S3_REGION: "us-east-1",
  S3_BUCKET: "b",
  S3_ACCESS_KEY_ID: "k",
  S3_SECRET_ACCESS_KEY: "s",
};

describe("loadEnv", () => {
  it("carga valores válidos con defaults", () => {
    const env = loadEnv(valid);
    expect(env.apiPort).toBe(3001);
    expect(env.s3.forcePathStyle).toBe(true);
    expect(env.corsOrigins).toEqual([]);
  });

  it("falla listando las variables que faltan", () => {
    expect(() => loadEnv({ ...valid, DATABASE_URL: "", S3_BUCKET: undefined })).toThrow(
      /DATABASE_URL, S3_BUCKET/,
    );
  });

  it("rechaza puerto inválido", () => {
    expect(() => loadEnv({ ...valid, API_PORT: "abc" })).toThrow(/API_PORT/);
  });
});

describe("loadEnv: usuario fijo, límites y CORS", () => {
  it("el usuario fijo está desactivado por defecto", () => {
    expect(loadEnv(valid).devFixedUser).toBe(false);
    expect(loadEnv({ ...valid, DEV_FIXED_USER: "0" }).devFixedUser).toBe(false);
  });

  it("DEV_FIXED_USER=1 lo activa fuera de producción", () => {
    expect(loadEnv({ ...valid, DEV_FIXED_USER: "1", NODE_ENV: "development" }).devFixedUser).toBe(
      true,
    );
  });

  it("DEV_FIXED_USER=1 con NODE_ENV=production impide arrancar", () => {
    expect(() => loadEnv({ ...valid, DEV_FIXED_USER: "1", NODE_ENV: "production" })).toThrow(
      /prohibido/,
    );
    expect(loadEnv({ ...valid, NODE_ENV: "production" }).devFixedUser).toBe(false);
  });

  it("rate limit configurable y validado", () => {
    expect(loadEnv(valid).rateLimit).toEqual({ ttlMs: 60000, max: 120 });
    expect(loadEnv({ ...valid, RATE_LIMIT_MAX: "5", RATE_LIMIT_TTL_MS: "1000" }).rateLimit).toEqual(
      { ttlMs: 1000, max: 5 },
    );
    expect(() => loadEnv({ ...valid, RATE_LIMIT_MAX: "0" })).toThrow(/RATE_LIMIT_MAX/);
  });

  it("CORS_ORIGIN rechaza el comodín", () => {
    expect(() => loadEnv({ ...valid, CORS_ORIGIN: "*" })).toThrow(/CORS_ORIGIN/);
    expect(loadEnv({ ...valid, CORS_ORIGIN: "http://a.test, http://b.test" }).corsOrigins).toEqual([
      "http://a.test",
      "http://b.test",
    ]);
  });
});
