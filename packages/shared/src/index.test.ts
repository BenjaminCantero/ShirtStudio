import { describe, expect, it } from "vitest";
import { APP_NAME } from "./index";

describe("shared", () => {
  it("exporta el nombre de la app", () => {
    expect(APP_NAME).toBe("ShirtStudio");
  });
});
