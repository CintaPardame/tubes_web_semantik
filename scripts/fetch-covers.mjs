import fs from 'node:fs';
import path from 'node:path';

const TTL_PATH = path.resolve('data/songs.ttl');
const FALLBACK_PATH = path.resolve('lib/fallback-data.ts');

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function normalize(str) {
  return (str || '')
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function pickBestDeezerMatch(results, title, artist) {
  if (!results.length) return null;
  const nTitle = normalize(title);
  const nArtist = normalize(artist);

  let best = results[0];
  let bestScore = -1;

  for (const item of results) {
    let score = 0;
    const itemTrack = normalize(item.title);
    const itemArtist = normalize(item.artist?.name);

    if (itemTrack === nTitle) score += 4;
    else if (itemTrack.includes(nTitle) || nTitle.includes(itemTrack)) score += 2;

    if (itemArtist === nArtist) score += 4;
    else if (itemArtist.includes(nArtist) || nArtist.includes(itemArtist)) score += 2;

    if (score > bestScore) {
      bestScore = score;
      best = item;
    }
  }

  return best?.album?.cover_big || best?.album?.cover_medium || null;
}

async function queryDeezer(term) {
  const url = `https://api.deezer.com/search?q=${encodeURIComponent(term)}&limit=5`;
  const res = await fetch(url, {
    headers: { 'User-Agent': 'IndoViralMusicArchive/1.0' },
  });
  if (!res.ok) return [];
  const data = await res.json();
  return data.data || [];
}

async function fetchCoverFromDeezer(title, artist) {
  let results = await queryDeezer(`${title} ${artist}`);
  if (!results.length) {
    results = await queryDeezer(title);
  }
  return pickBestDeezerMatch(results, title, artist);
}

function updateFallbackCover(fallback, songId, title, newCover) {
  const byIdRegex = new RegExp(
    `(id:\\s*'${songId.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}'[\\s\\S]*?coverUrl:\\s*)(?:getArtistPhoto\\([^)]*\\)|'[^']*'|"[^"]*")`,
    'g'
  );
  if (byIdRegex.test(fallback)) {
    return fallback.replace(byIdRegex, `$1'${newCover}'`);
  }
  const escapedTitle = title.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const byTitleRegex = new RegExp(
    `(title:\\s*['"]${escapedTitle}['"][\\s\\S]*?coverUrl:\\s*)(?:getArtistPhoto\\([^)]*\\)|'[^']*'|"[^"]*")`,
    'g'
  );
  return fallback.replace(byTitleRegex, `$1'${newCover}'`);
}

async function main() {
  let ttl = fs.readFileSync(TTL_PATH, 'utf8');
  let fallback = fs.readFileSync(FALLBACK_PATH, 'utf8');

  const blockRegex = /(ex:([^\n]+?)\s+a\s+ex:Song[\s\S]*?\n\s*ex:spotifyUrl\s+"[^"]+"\s*\.)/g;
  const matches = [...ttl.matchAll(blockRegex)];

  const pending = matches.filter((m) => {
    const coverMatch = m[1].match(/ex:coverUrl\s+"([^"]+)"/);
    return (
      coverMatch &&
      !coverMatch[1].includes('mzstatic.com') &&
      !coverMatch[1].includes('dzcdn.net')
    );
  });

  console.log(`Total songs: ${matches.length}, Pending (Unsplash): ${pending.length}`);

  let updatedCount = 0;
  let failedCount = 0;

  for (let i = 0; i < pending.length; i++) {
    const fullBlock = pending[i][1];
    const songId = pending[i][2].trim();

    const titleMatch = fullBlock.match(/schema:name\s+"([^"]+)"/);
    const artistMatch = fullBlock.match(/schema:byArtist\s+"([^"]+)"/);
    const coverMatch = fullBlock.match(/ex:coverUrl\s+"([^"]+)"/);

    if (!titleMatch || !artistMatch || !coverMatch) continue;

    const title = titleMatch[1];
    const artist = artistMatch[1];
    const oldCover = coverMatch[1];

    try {
      const newCover = await fetchCoverFromDeezer(title, artist);
      if (newCover) {
        const updatedBlock = fullBlock.replace(
          `ex:coverUrl "${oldCover}"`,
          `ex:coverUrl "${newCover}"`
        );
        ttl = ttl.replace(fullBlock, updatedBlock);
        fallback = updateFallbackCover(fallback, songId, title, newCover);

        updatedCount++;
        console.log(`[${i + 1}/${pending.length}] OK: ${title} - ${artist}`);
      } else {
        failedCount++;
        console.log(`[${i + 1}/${pending.length}] NOT FOUND: ${title} - ${artist}`);
      }
    } catch (err) {
      failedCount++;
      console.log(`[${i + 1}/${pending.length}] ERR (${err.message}): ${title} - ${artist}`);
    }

    await sleep(180);
  }

  fs.writeFileSync(TTL_PATH, ttl, 'utf8');
  fs.writeFileSync(FALLBACK_PATH, fallback, 'utf8');

  console.log(`\nDone! Newly updated: ${updatedCount}, Still not found: ${failedCount}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
