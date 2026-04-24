import fs from 'fs';
import path from 'path';
import { pipeline } from 'stream/promises';
import { Readable } from 'stream';

const POKEMON_MAX = Number(process.env.POKEMON_MAX ?? 1025);
const CONCURRENCY = Number(process.env.CONCURRENCY ?? 5);
const DELAY_MS = Number(process.env.DELAY_MS ?? 200);
const OUT_JSON = 'public/data/pokemon-master.json';
const IMG_DIR = 'public/images/pokemon';
const OGG_DIR = 'public/sounds/cries';

fs.mkdirSync(path.dirname(OUT_JSON), { recursive: true });
fs.mkdirSync(IMG_DIR, { recursive: true });
fs.mkdirSync(OGG_DIR, { recursive: true });

async function fetchJson(url) {
  for (let i = 0; i < 3; i++) {
    try {
      const r = await fetch(url);
      if (r.ok) return r.json();
    } catch { /* retry */ }
    await new Promise((r) => setTimeout(r, 1000 * (i + 1)));
  }
  throw new Error(`Failed: ${url}`);
}

async function downloadFile(url, out) {
  if (fs.existsSync(out)) return true;
  try {
    const r = await fetch(url);
    if (!r.ok) return false;
    await pipeline(Readable.fromWeb(r.body), fs.createWriteStream(out));
    return true;
  } catch {
    return false;
  }
}

async function fetchOne(id) {
  const p = await fetchJson(`https://pokeapi.co/api/v2/pokemon/${id}`);
  const s = await fetchJson(`https://pokeapi.co/api/v2/pokemon-species/${id}`);

  const nameJa = s.names.find((n) => n.language.name === 'ja-Hrkt')?.name
              ?? s.names.find((n) => n.language.name === 'ja')?.name
              ?? p.name;
  const genus  = s.genera.find((g) => g.language.name === 'ja')?.genus ?? '';
  const flavor = s.flavor_text_entries
                  .find((e) => e.language.name === 'ja-Hrkt')?.flavor_text
              ?? s.flavor_text_entries.find((e) => e.language.name === 'ja')?.flavor_text
              ?? '';
  const genUrlMatch = s.generation.url.match(/\/(\d+)\/$/);
  const genNum = genUrlMatch ? parseInt(genUrlMatch[1], 10) : 1;

  const spriteSrc = p.sprites?.other?.['official-artwork']?.front_default
                 ?? p.sprites?.front_default;
  if (spriteSrc) await downloadFile(spriteSrc, path.join(IMG_DIR, `${id}.png`));

  const cryOgg = p.cries?.latest;
  if (cryOgg) await downloadFile(cryOgg, path.join(OGG_DIR, `${id}.ogg`));

  return {
    id,
    nameJa,
    nameEn: p.name,
    types: p.types.map((t) => t.type.name),
    height: p.height,
    weight: p.weight,
    spriteUrl: `/images/pokemon/${id}.png`,
    cryUrlOgg: `/sounds/cries/${id}.ogg`,
    cryUrlMp3: `/sounds/cries/${id}.mp3`,
    generation: genNum,
    genus,
    flavorText: flavor.replace(/[\n\f]/g, ' '),
  };
}

async function main() {
  const all = [];
  for (let i = 1; i <= POKEMON_MAX; i += CONCURRENCY) {
    const batch = [];
    for (let j = 0; j < CONCURRENCY && i + j <= POKEMON_MAX; j++) {
      const id = i + j;
      batch.push(
        fetchOne(id).catch((e) => {
          console.warn(`#${id} skipped: ${e.message}`);
          return null;
        })
      );
    }
    const results = await Promise.all(batch);
    all.push(...results.filter(Boolean));
    if (all.length % 25 === 0 || i + CONCURRENCY > POKEMON_MAX) {
      console.log(`Fetched ${all.length}/${POKEMON_MAX}`);
    }
    await new Promise((r) => setTimeout(r, DELAY_MS));
  }
  all.sort((a, b) => a.id - b.id);
  fs.writeFileSync(OUT_JSON, JSON.stringify(all, null, 2), 'utf-8');
  console.log(`✅ Done — ${all.length} Pokemon written to ${OUT_JSON}`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
