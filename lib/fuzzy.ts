/**
 * Fuzzy search & Typo-tolerance utility for IndoViral Music Search
 */

// Hitung Levenshtein Distance antara dua kata
export function levenshteinDistance(a: string, b: string): number {
  const an = a.length;
  const bn = b.length;
  if (an === 0) return bn;
  if (bn === 0) return an;

  const matrix = Array.from({ length: bn + 1 }, () => new Array<number>(an + 1).fill(0));

  for (let i = 0; i <= an; i++) matrix[0][i] = i;
  for (let j = 0; j <= bn; j++) matrix[j][0] = j;

  for (let j = 1; j <= bn; j++) {
    for (let i = 1; i <= an; i++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      matrix[j][i] = Math.min(
        matrix[j - 1][i] + 1,      // deletion
        matrix[j][i - 1] + 1,      // insertion
        matrix[j - 1][i - 1] + cost // substitution
      );
    }
  }

  return matrix[bn][an];
}

// Normalisasi teks (huruf kecil, buang simbol)
function normalizeText(text: string): string {
  return (text || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Menghitung skor kemiripan antara query pencarian dan target string.
 * Mengembalikan skor 0 s/d 100 (makin tinggi makin cocok).
 * Mampu mentoleransi typo (misal: 'shela' -> 'sheila', 'kngn' -> 'kangen', 'terllu' -> 'terlalu')
 */
export function calculateFuzzyScore(query: string, target: string): number {
  const normQuery = normalizeText(query);
  const normTarget = normalizeText(target);

  if (!normQuery || !normTarget) return 0;

  // 1. Exact match atau target persis diawali query
  if (normTarget === normQuery) return 100;
  if (normTarget.startsWith(normQuery)) return 95;
  if (normTarget.includes(normQuery)) return 90;

  // 2. Token / Multi-word match
  const queryTokens = normQuery.split(' ').filter(Boolean);
  const targetTokens = normTarget.split(' ').filter(Boolean);

  let tokenMatchCount = 0;
  let totalTokenScore = 0;

  for (const qToken of queryTokens) {
    let bestScoreForToken = 0;

    for (const tToken of targetTokens) {
      if (tToken === qToken) {
        bestScoreForToken = Math.max(bestScoreForToken, 100);
        continue;
      }
      if (tToken.startsWith(qToken) || tToken.includes(qToken)) {
        bestScoreForToken = Math.max(bestScoreForToken, 80);
        continue;
      }

      // Hitung toleransi typo Levenshtein
      const dist = levenshteinDistance(qToken, tToken);
      const maxLen = Math.max(qToken.length, tToken.length);

      // Jika typo 1 huruf (panjang >= 3) atau 2 huruf (panjang >= 5)
      if ((maxLen <= 4 && dist <= 1) || (maxLen > 4 && dist <= 2)) {
        const similarity = Math.max(0, 1 - dist / maxLen);
        bestScoreForToken = Math.max(bestScoreForToken, Math.round(similarity * 75));
      }
    }

    if (bestScoreForToken > 0) {
      tokenMatchCount++;
      totalTokenScore += bestScoreForToken;
    }
  }

  if (queryTokens.length > 0 && tokenMatchCount === queryTokens.length) {
    return Math.round(totalTokenScore / queryTokens.length);
  }

  if (tokenMatchCount > 0) {
    return Math.round((totalTokenScore / queryTokens.length) * 0.7);
  }

  // 3. Fallback: Full string Levenshtein distance jika query pendek / satu kata
  if (queryTokens.length === 1 && normTarget.length <= 30) {
    const fullDist = levenshteinDistance(normQuery, normTarget);
    if (fullDist <= 2) {
      return 60;
    }
  }

  return 0;
}
