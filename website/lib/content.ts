import { readFile } from "node:fs/promises";
import path from "node:path";
import { Marked } from "marked";
import type { Locale } from "@/i18n/routing";

export const DOCS = ["getting-started", "organization", "automation", "gemini", "privacy"] as const;
export type DocSlug = (typeof DOCS)[number];

const slugify = (s: string) =>
  s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const plain = (html: string) => html.replace(/<[^>]+>/g, " ").replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, "&").replace(/\s+/g, " ").trim();

export interface Section {
  id: string;
  title: string;
  text: string;
}
export interface Article {
  title: string;
  summary: string;
  html: string;
  sections: Section[];
}
/** Reads one of the repository's own Markdown files at build time. First line is the title, second paragraph the summary. */
export async function readArticle(folder: "docs" | "legal", locale: Locale, name: string): Promise<Article> {
  const source = await readFile(path.join(process.cwd(), "content", folder, locale, `${name}.md`), "utf8");
  const [, title = "", summary = "", body = ""] = source.match(/^# (.+)\n\n(.+)\n\n([\s\S]*)$/) ?? [];
  const sections: Section[] = [];
  const marked = new Marked({
    renderer: {
      heading({ tokens, depth }) {
        const inner = this.parser.parseInline(tokens);
        if (depth !== 2) return `<h${depth}>${inner}</h${depth}>`;
        const id = slugify(plain(inner));
        sections.push({ id, title: plain(inner), text: "" });
        return `<h2 id="${id}">${inner}</h2>`;
      },
      link({ href, tokens }) {
        // Internal links are written without a locale: [text](/docs/gemini)
        return `<a href="${href.startsWith("/") ? `/${locale}${href}` : href}">${this.parser.parseInline(tokens)}</a>`;
      },
    },
  });
  const html = await marked.parse(body);
  html.split(/<h2 id="[^"]+">/).slice(1).forEach((chunk, i) => {
    sections[i]!.text = plain(chunk.slice(chunk.indexOf("</h2>") + 5));
  });
  return { title, summary, html, sections };
}
