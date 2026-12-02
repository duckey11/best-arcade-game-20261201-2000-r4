// main.ts — hands the Emberwing Tide entry in. Node 22, stdlib only.
// Copies game/ and screenshots/ from this repository to the output
// directory (MAKEFUN_OUTPUT_DIR, or /output), then writes
// dossier.json with buildDossier from the kit's vendored library.
// Deterministic: two runs write byte-identical output, no timestamps.
import { buildDossier, DossierError } from './vendor/makefun-game.ts';
import { cpSync, existsSync, mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const REPO_ROOT = dirname(fileURLToPath(import.meta.url));
const OUTPUT_DIR = process.env.MAKEFUN_OUTPUT_DIR || '/output';

const CAPS = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function cleanOutputDir(dir: string): void {
  // Clear the directory's contents, never the directory itself.
  if (!existsSync(dir)) {
    mkdirSync(dir, { recursive: true });
    return;
  }
  for (const entry of readdirSync(dir)) {
    rmSync(join(dir, entry), { recursive: true, force: true });
  }
}

function main(): void {
  cleanOutputDir(OUTPUT_DIR);
  cpSync(join(REPO_ROOT, 'game'), join(OUTPUT_DIR, 'game'), { recursive: true });
  cpSync(join(REPO_ROOT, 'screenshots'), join(OUTPUT_DIR, 'screenshots'), { recursive: true });
  let dossier: Uint8Array;
  try {
    dossier = buildDossier(OUTPUT_DIR, CAPS);
  } catch (err) {
    if (err instanceof DossierError) {
      console.error(`dossier refused: ${err.message}`);
      if (err.limit) console.error(`limit: ${err.limit}`);
      process.exit(1);
    }
    throw err;
  }
  writeFileSync(join(OUTPUT_DIR, 'dossier.json'), dossier);
}

main();
