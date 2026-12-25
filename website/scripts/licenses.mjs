/** Lists direct dependencies and the license each package declares. Run after changing dependencies. */
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const site = fileURLToPath(new URL("..", import.meta.url));
const app = path.join(site, "..");
const npm = (root) => {
  const { dependencies } = JSON.parse(readFileSync(path.join(root, "package.json"), "utf8"));
  return Object.keys(dependencies).map((name) => {
    const p = JSON.parse(readFileSync(path.join(root, "node_modules", name, "package.json"), "utf8"));
    return { name, version: p.version, license: p.license ?? "—" };
  });
};
const cargo = () => {
  const manifest = path.join(app, "src-tauri/Cargo.toml");
  const bin = path.join(homedir(), ".cargo/bin/cargo");
  const meta = JSON.parse(execFileSync(existsSync(bin) ? bin : "cargo", ["metadata", "--format-version", "1", "--locked", "--offline", "--manifest-path", manifest], { maxBuffer: 1 << 28 }));
  const own = new Set(meta.workspace_members);
  const direct = new Set(meta.resolve.nodes.filter((n) => own.has(n.id)).flatMap((n) => n.deps.filter((d) => d.dep_kinds.some((k) => k.kind === null)).map((d) => d.pkg)));
  return meta.packages.filter((p) => direct.has(p.id) && !own.has(p.id)).map((p) => ({ name: p.name, version: p.version, license: p.license ?? "—" }));
};
const sort = (l) => l.sort((a, b) => a.name.localeCompare(b.name));
const out = { app: sort(npm(app)), core: sort(cargo()), site: sort(npm(site)) };
writeFileSync(path.join(site, "content/licenses.json"), JSON.stringify(out, null, 2) + "\n");
console.log(Object.entries(out).map(([k, v]) => `${k}: ${v.length}`).join(", "));
