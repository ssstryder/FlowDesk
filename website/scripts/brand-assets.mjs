/** Derives every brand size from the app's official icon. The artwork itself is never changed. */
import sharp from "sharp";
import { fileURLToPath } from "node:url";

const at = (p) => fileURLToPath(new URL(p, import.meta.url));
const source = at("../../src/assets/app-icon.png");
// The 1024px icon carries macOS padding; the squircle itself starts at 100px and is 824px wide.
const tile = await sharp(source).extract({ left: 100, top: 100, width: 824, height: 824 }).png().toBuffer();

await Promise.all([
  sharp(tile).resize(640).webp({ quality: 92, alphaQuality: 100 }).toFile(at("../public/brand/logo.webp")),
  sharp(tile).resize(512).png({ compressionLevel: 9 }).toFile(at("../public/brand/icon-512.png")),
  sharp(tile).resize(192).png({ compressionLevel: 9 }).toFile(at("../public/brand/icon-192.png")),
  sharp(tile).resize(64).png({ compressionLevel: 9 }).toFile(at("../app/icon.png")),
  // iOS rounds the corners itself and doesn't support transparency: fill them with the tile's own light tone.
  sharp(tile).resize(180).flatten({ background: "#eef1ff" }).png({ compressionLevel: 9 }).toFile(at("../app/apple-icon.png")),
]);
