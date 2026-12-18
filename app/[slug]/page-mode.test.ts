import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

describe("public page cache", () => {
  it.each(["", "calculators/", "[slug]/", "blog/", "blog/[slug]/"])("refreshes /%s hourly", (path) => {
    const source = readFileSync(`app/${path}page.tsx`, "utf8");
    expect(source).toContain("export const revalidate = 3600");
    expect(source).not.toContain("force-dynamic");
    if (path.includes("[slug]")) {
      expect(source).toMatch(/generateStaticParams\(\)\s*\{\s*return \[\]/);
    }
  });
});
