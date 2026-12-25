import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { product } from "@/config/product";
import { DOCS, readArticle } from "@/lib/content";
import en from "@/messages/en.json";
import pt from "@/messages/pt-PT.json";

const flat = (o: object, prefix = ""): [string, string][] =>
  Object.entries(o).flatMap(([k, v]) => (typeof v === "object" ? flat(v, `${prefix}${k}.`) : [[`${prefix}${k}`, v] as [string, string]]));
const vars = (s: string) => [...s.matchAll(/\{(\w+)/g)].map((m) => m[1]).filter((v) => !/^(No|Nenhum|one|other)$/.test(v!)).sort();

describe("translations", () => {
  const a = new Map(flat(en));
  const b = new Map(flat(pt));
  it("has the same keys in both languages", () => expect([...b.keys()].sort()).toEqual([...a.keys()].sort()));
  it("has no empty text", () => expect([...a, ...b].filter(([, v]) => !String(v).trim())).toEqual([]));
  it("uses the same simple variables", () => {
    for (const [k, v] of a) if (!v.includes("plural")) expect(vars(b.get(k)!), k).toEqual(vars(v));
  });
  it("uses European Portuguese", () => {
    const legal = ["privacy", "terms"].map((f) => readFileSync(path.join("content/legal/pt-PT", `${f}.md`), "utf8"));
    const docs = DOCS.map((f) => readFileSync(path.join("content/docs/pt-PT", `${f}.md`), "utf8"));
    const text = [...b.values(), ...legal, ...docs].join("\n");
    expect(text.match(/\b(você|arquivos? de texto|tela|baixar|deletar|usuários?|configurações|gerenciar|salvar|compartilhar)\b/giu)).toBeNull();
  });
});

it("documentation has the same structure in both languages", async () => {
  for (const slug of DOCS) {
    const [x, y] = await Promise.all([readArticle("docs", "en", slug), readArticle("docs", "pt-PT", slug)]);
    expect(x.title && x.summary && y.title && y.summary).toBeTruthy();
    expect(y.sections.length).toBe(x.sections.length);
  }
});

// Only meaningful inside the app's repository.
it.runIf(existsSync("../src-tauri/tauri.conf.json"))("shows the app's real version", () => {
  expect(product.version).toBe(JSON.parse(readFileSync("../package.json", "utf8")).version);
});
