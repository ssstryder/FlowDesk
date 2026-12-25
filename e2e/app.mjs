import { spawn } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, realpathSync, rmSync, utimesSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import process from "node:process";
import { createInterface } from "node:readline";
import { setTimeout as sleep } from "node:timers/promises";

const BIN = new URL("../src-tauri/target/e2e/debug/flowdesk", import.meta.url).pathname;

const OLD = new Date(Date.now() - 7 * 86_400_000);

/** Temporary home folder: the app never sees the user's files, data or settings. */
export function createHome(files) {
  const home = realpathSync(mkdtempSync(join(tmpdir(), "flowdesk-e2e-")));
  mkdirSync(join(home, "Downloads"));
  for (const [path, data] of Object.entries(files)) {
    mkdirSync(dirname(join(home, path)), { recursive: true });
    writeFileSync(join(home, path), data);
    // Files changed seconds ago count as still being written, and are left alone.
    utimesSync(join(home, path), OLD, OLD);
  }
  return {
    path: home,
    has: (p) => existsSync(join(home, p)),
    remove: () => rmSync(home, { recursive: true, force: true }),
  };
}

/** Code that runs in the app's own window; it only clicks what a person could click. */
const HELPERS = `
  const visible = (e) => e.getClientRects().length > 0;
  const name = (e) => (e.getAttribute("aria-label") ?? e.closest("label")?.textContent ?? e.textContent).trim();
  const all = (css, text) => [...document.querySelectorAll(css)].filter((e) => visible(e) && !e.disabled
    && (text instanceof RegExp ? text.test(name(e)) : name(e) === text));
`;

export async function launch(home) {
  const child = spawn(decodeURI(BIN), [], {
    env: { ...process.env, HOME: home.path },
    stdio: ["pipe", "pipe", "pipe"],
  });
  let errors = "";
  child.stderr.on("data", (d) => (errors += d));
  const replies = new Map();
  let sent = 0;
  createInterface({ input: child.stdout }).on("line", (l) => {
    const [, id, result] = /^E2E (\w+) (.*)$/.exec(l) ?? [];
    replies.get(id)?.(result);
    replies.delete(id);
  });
  const exited = new Promise((r) => child.once("exit", (code, signal) => r(code ?? signal)));

  const evaluate = async (body, timeout = 10_000, panel = false) => {
    const id = `${panel ? "t" : ""}${++sent}`;
    const js = `(() => { try { ${HELPERS} return { ok: (() => { ${body} })() ?? null }; } catch (e) { return { error: String(e) }; } })()`;
    const reply = new Promise((r) => replies.set(id, r));
    child.stdin.write(`${id} ${js.replaceAll("\n", " ")}\n`);
    const text = await Promise.race([
      reply,
      exited.then((c) => Promise.reject(new Error(`app exited (${c}): ${errors}`))),
      sleep(timeout, undefined, { ref: false }).then(() => Promise.reject(new Error("no reply from the window"))),
    ]);
    const { ok, error } = text ? JSON.parse(text) : {};
    if (error) throw new Error(error);
    return ok;
  };
  const until = async (what, body, timeout = 20_000) => {
    const end = Date.now() + timeout;
    for (;;) {
      const value = await evaluate(body);
      if (value) return value;
      if (Date.now() > end) throw new Error(`timed out: ${what}\n${await evaluate("return document.body.innerText")}`);
      await sleep(80);
    }
  };
  // Evaluations sent while the page loads are lost, so the first one is repeated.
  for (let i = 0; !(await evaluate("return document.readyState === 'complete'", 500).catch(() => false)); i++) {
    if (i > 40) throw new Error(`the window never loaded: ${errors}`);
    await sleep(100);
  }
  const literal = (t) => (t instanceof RegExp ? String(t) : JSON.stringify(t));
  return {
    evaluate,
    /** Runs code in the menu bar panel, which is a window of its own. */
    panel: (body) => evaluate(body, 10_000, true),
    until,
    click: (text, css = "button,a,[role=radio],[role=menuitem],input") =>
      until(
        `click ${text}`,
        `const e = all(${literal(css)}, ${literal(text)})[0]; if (!e) return false; e.click(); return true;`,
      ),
    see: (text) =>
      until(
        `see ${text}`,
        text instanceof RegExp
          ? `return ${text}.test(document.body.innerText)`
          : `return document.body.innerText.includes(${literal(text)})`,
      ),
    go: (route) => evaluate(`window.location.hash = ${literal(`#${route}`)}; return true;`),
    quit: async () => {
      child.stdin.end();
      return exited;
    },
    kill: () => {
      child.kill("SIGKILL");
      return exited;
    },
  };
}
