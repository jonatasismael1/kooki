import { describe, expect, it } from "vitest";
import { cobaltHeaders } from "./cobalt-auth.js";
describe("Cobalt credential boundary", () => {
  it("authenticates only the configured API origin", () => {
    expect(cobaltHeaders("http://cobalt:9000/tunnel?id=fixture", "http://cobalt:9000/", "fixture"))
      .toEqual({ Authorization: "Api-Key fixture" });
  });
  it("never forwards the key to external media, alternate ports or deceptive names", () => {
    for (const target of ["https://video.example/media", "http://cobalt:9001/tunnel", "http://cobalt.evil/tunnel"])
      expect(cobaltHeaders(target, "http://cobalt:9000/", "fixture")).toEqual({});
  });
  it("preserves anonymous deployments when no key is configured", () => {
    expect(cobaltHeaders("http://cobalt:9000/", "http://cobalt:9000/")).toEqual({});
  });
});
