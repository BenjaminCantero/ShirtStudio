import { describe, expect, it } from "vitest";
import { APP_NAME } from "@shirtstudio/shared";

describe("web", () => {
  it("consume shared", () => {
    expect(APP_NAME).toBe("CreateShirt");
  });
});
