import { describe, expect, it } from "vitest";
import en from "@/i18n/locales/en.json";
import pt from "@/i18n/locales/pt-PT.json";
import { resolveLanguage } from "@/i18n/config";

type Tree = { [key: string]: string | Tree };
const flatten = (tree: Tree, prefix = ""): [string, string][] =>
  Object.entries(tree).flatMap(([k, v]) =>
    typeof v === "string" ? [[prefix + k, v] as [string, string]] : flatten(v, `${prefix}${k}.`),
  );
const EN = new Map(flatten(en));
const PT = new Map(flatten(pt));
const sources = import.meta.glob("../src/**/*.{ts,tsx}", { query: "?raw", import: "default", eager: true }) as Record<
  string,
  string
>;
const exists = (key: string) => EN.has(key) || EN.has(`${key}_other`);

describe("locales", () => {
  it("have the same keys in both languages", () => {
    expect([...PT.keys()].sort()).toEqual([...EN.keys()].sort());
  });

  it("have no empty text and use the same variables", () => {
    const vars = (s: string) => [...s.matchAll(/{{(\w+)}}/g)].map((m) => m[1]).sort();
    for (const [key, text] of EN) {
      expect(text.trim(), key).not.toBe("");
      expect(PT.get(key)?.trim(), key).toBeTruthy();
      expect(vars(PT.get(key)!), key).toEqual(vars(text));
    }
  });

  it("contain every key used in the code", () => {
    const missing: string[] = [];
    for (const [file, code] of Object.entries(sources)) {
      // Literal keys, including both sides of a ternary inside t(...).
      for (const call of code.matchAll(/\bt\(([^`)]*)/g))
        for (const m of call[1]!.matchAll(/"([a-zA-Z][\w-]*(?:\.[\w-]+)+)"/g))
          if (!exists(m[1]!)) missing.push(`${file}: ${m[1]}`);
      // Dynamic keys: at least one entry must fit the template.
      for (const m of code.matchAll(/\bt\(\s*`([^`]+)`/g)) {
        const pattern = new RegExp(
          `^${m[1]!
            .replace(/\$\{(?:[^{}]|\{[^}]*\})*\}/g, "@")
            .replace(/\./g, "\\.")
            .replace(/@/g, "[\\w.-]+")}(_other)?$`,
        );
        if (![...EN.keys()].some((k) => pattern.test(k))) missing.push(`${file}: ${m[1]}`);
      }
    }
    expect(missing).toEqual([]);
  });

  it("use European Portuguese", () => {
    const brazilian =
      /\b(você|arquivo de texto|tela|deletar|usuário|gerenciar|salvar|configurações|baixar|celular|time out)\b/i;
    expect([...PT].filter(([, text]) => brazilian.test(text))).toEqual([]);
  });

  it("follow the system language when set to automatic", () => {
    expect(resolveLanguage("auto", "pt-PT")).toBe("pt-PT");
    expect(resolveLanguage("auto", "de-DE")).toBe("en");
    expect(resolveLanguage("en", "pt-PT")).toBe("en");
  });
});
