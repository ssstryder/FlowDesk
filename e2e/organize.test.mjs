import assert from "node:assert/strict";
import { Buffer } from "node:buffer";
import { readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { after, test } from "node:test";
import { createHome, launch } from "./app.mjs";

const text = (n) => Array.from({ length: 400 }, (_, i) => `palavra${(i * 7919 + n) % 10007}`).join(" ");
const home = createHome({
  "Downloads/fatura.pdf": "%PDF-1.4 fatura",
  "Downloads/ferias.jpg": "imagem",
  "Downloads/musica.mp3": "som",
  "Downloads/relatorio.txt": text(1),
  "Downloads/relatorio alterado.txt": `${text(1)} mais uma frase`,
  "Downloads/projeto/package.json": "{}",
  "Downloads/projeto/index.js": "1",
  "Library/Caches/com.exemplo/dados.bin": Buffer.alloc(14_000_000, 1),
});
let app;
after(async () => {
  await app?.kill();
  home.remove();
});

const originals = ["fatura.pdf", "ferias.jpg", "musica.mp3", "relatorio.txt", "relatorio alterado.txt"];
const inPlace = () => originals.filter((f) => home.has(`Downloads/${f}`)).length;
const language = () => app.evaluate("return document.documentElement.lang");

test("first run: chooses a folder without moving anything", async () => {
  app = await launch(home);
  await app.until("onboarding", `return document.querySelector("main h1")?.textContent`);
  if ((await language()) !== "pt-PT") {
    // The system language decides the first screen; from the second on the test uses Portuguese.
    await app.click(/^(Get started|Start|Começar)$/);
    await app.click(/Português/);
  } else await app.click("Começar");
  await app.see("Em que idioma preferes usar o FlowDesk?");
  await app.click("Continuar");
  await app.see("Escolhe o aspeto");
  await app.click("Continuar");
  await app.see("Que pastas queres organizar?");
  await app.click("Adicionar Transferências");
  await app.see("Adicionada");
  for (const step of [
    "O macOS pode pedir-te autorização",
    "O que não deve ser mexido?",
    "Queres ajuda do Gemini?",
    "Queres que o FlowDesk trabalhe sozinho?",
    "Está tudo pronto",
  ]) {
    await app.click("Continuar");
    await app.see(step);
  }
  await app.click("Abrir o FlowDesk");
  await app.until("dashboard", `return window.location.hash === "#/"`);
  assert.equal(inPlace(), originals.length);
});

test("simulates, organises only after confirmation, and undoes", async () => {
  await app.go("/organize");
  await app.click("Simular");
  await app.see("Simulação: ");
  assert.equal(inPlace(), originals.length, "a simulation moves nothing");
  await app.click("Executar plano");
  await app.see(/Mover 5 ficheiros\?/);
  assert.equal(inPlace(), originals.length, "nothing moves before the confirmation");
  await app.click("Executar plano", "[role=alertdialog] button");
  await app.see("Ver no histórico");
  assert.equal(inPlace(), 0);
  assert.ok(home.has("Downloads/projeto/index.js"), "software projects stay where they are");
  await app.go("/history");
  await app.click(/^Anular/, "main button");
  await app.click(/^Anular/, "[role=alertdialog] button");
  await app.see("5 ficheiros voltaram à origem");
  assert.equal(inPlace(), originals.length);
  assert.equal(readFileSync(join(home.path, "Downloads/ferias.jpg"), "utf8"), "imagem");
});

test("finds similar files and measures the disk", async () => {
  await app.go("/duplicates?tab=similar");
  await app.click("Procurar semelhantes");
  await app.see("relatorio alterado.txt");
  await app.go("/space");
  await app.click("Pasta pessoal");
  await app.click("Library", "main ul button");
  await app.until("caches", `return all("main ul button", "Caches").length > 0`);
  await app.click("Onde limpar");
  await app.see("com.exemplo");
  assert.equal(statSync(join(home.path, "Library/Caches/com.exemplo/dados.bin")).size, 14_000_000);
});

test("the menu bar panel follows the app and starts a simulation", async () => {
  const text = () => app.panel("return document.body.innerText");
  assert.match(await text(), /Transferências/);
  assert.match(await text(), /Última organização/);
  assert.equal(
    await app.panel(`const e = all("button", "Simular Transferências")[0]; e.click(); return e.disabled;`),
    false,
  );
  await app.see("Simulação: Transferências");
  assert.equal(inPlace(), originals.length);
});

test("keeps settings and history after a sudden stop", async () => {
  assert.equal(await app.kill(), "SIGKILL");
  app = await launch(home);
  await app.until("dashboard", `return document.querySelector("nav") && window.location.hash !== "#/onboarding"`);
  assert.equal(await language(), "pt-PT");
  await app.go("/history");
  await app.see("Anulada");
  assert.equal(inPlace(), originals.length);
  assert.equal(await app.quit(), 0);
});
