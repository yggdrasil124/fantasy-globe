import { copyFile, mkdir } from "node:fs/promises";
import path from "node:path";

const vault =
  process.env.OBSIDIAN_VAULT ||
  "/home/yggdrasil124/Documents/Obsidian Vault";
const target = path.join(vault, ".obsidian", "plugins", "fantasy-globe");

await mkdir(target, { recursive: true });

for (const file of ["main.js", "manifest.json", "styles.css"]) {
  await copyFile(file, path.join(target, file));
}

console.log(`Deployed Fantasy Globe to ${target}`);
