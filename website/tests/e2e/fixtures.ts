import { expect, test as base } from "@playwright/test";

export const PAGES = ["", "/features", "/download", "/changelog", "/roadmap", "/docs", "/docs/getting-started", "/docs/organization", "/docs/automation", "/docs/gemini", "/docs/privacy", "/support", "/privacy", "/terms", "/licenses"];
export const LOCALES = ["en", "pt-PT"] as const;

/** Every test also fails on an unexpected console error, page error or request to another host. */
export const test = base.extend<{ clean: void; allow: { errors: RegExp | null } }>({
  allow: async ({}, provide) => provide({ errors: null }),
  clean: [
    async ({ page, allow }, provide) => {
      const problems: string[] = [];
      page.on("console", (m) => m.type() === "error" && problems.push(m.text()));
      page.on("pageerror", (e) => problems.push(e.message));
      page.on("request", (r) => {
        const { protocol, hostname } = new URL(r.url());
        if (protocol.startsWith("http") && hostname !== "localhost") problems.push(`external request: ${r.url()}`);
      });
      await provide();
      expect(problems.filter((p) => !allow.errors?.test(p))).toEqual([]);
    },
    { auto: true },
  ],
});
export { expect };
