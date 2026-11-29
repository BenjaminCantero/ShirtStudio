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
