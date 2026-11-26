import { Song, SparqlResponseBinding } from './types';
import { FALLBACK_SONGS } from './fallback-data';
import { calculateFuzzyScore } from './fuzzy';

export const FUSEKI_ENDPOINT =
  process.env.NEXT_PUBLIC_FUSEKI_ENDPOINT || 'http://localhost:3030/nostalgia_music/sparql';

export interface SearchParams {
  query?: string;
  genre?: string;
}

/**
 * Builds SPARQL 1.1 query for IndoViral Music Search
 */
export function buildSearchQuery(params: SearchParams): string {
  const { query, genre } = params;

  let filters = `
    FILTER (?year >= 1990 && ?year <= 2010)
  `;

  if (genre && genre !== 'all') {
    filters += `
    FILTER (regex(?genre, "${genre}", "i"))
    `;
  }

  // Jika ada query teks, tambahkan filter pencarian multi-field di level SPARQL
  if (query && query.trim() !== '') {
    const cleanTokens = query
      .replace(/[\\"]/g, '')
      .split(' ')
      .filter((t) => t.length > 1);

    if (cleanTokens.length > 0) {
      // Izinkan pencarian substring per token agar toleran di level SPARQL
      const regexConditions = cleanTokens
        .map(
          (token) =>
            `(regex(?title, "${token}", "i") || regex(?artist, "${token}", "i") || regex(?composer, "${token}", "i") || regex(?singer, "${token}", "i") || regex(?band, "${token}", "i") || regex(?album, "${token}", "i"))`
        )
        .join(' || ');

      filters += `
    # Filter token SPARQL (Typo-Tolerance diperkuat di scoring engine)
    FILTER (${regexConditions})
      `;
    }
  }

  return `
PREFIX schema: <https://schema.org/>
PREFIX ex: <http://indoviral.org/music#>
PREFIX xsd: <http://www.w3.org/2001/XMLSchema#>

SELECT ?song ?title ?artist ?composer ?singer ?band ?album ?year ?genre ?origin ?whyViralNow ?description ?coverUrl ?spotifyUrl
WHERE {
  ?song a ex:Song ;
        schema:name ?title ;
        schema:byArtist ?artist ;
        schema:composer ?composer ;
        ex:singer ?singer ;
        ex:band ?band ;
        schema:inAlbum ?album ;
        schema:datePublished ?year ;
        schema:genre ?genre ;
        ex:origin ?origin ;
        ex:whyViralNow ?whyViralNow ;
        schema:description ?description ;
        ex:coverUrl ?coverUrl ;
        ex:spotifyUrl ?spotifyUrl .

  ${filters}
}
ORDER BY ?year ?title
  `.trim();
}

/**
 * Executes SPARQL Query against Apache Jena Fuseki with fallback to local RDF triples.
 * Dilengkapi algoritma Fuzzy Scoring & Levenshtein Distance untuk mentoleransi typo input pengguna.
 */
export async function executeSparql(
  sparqlQuery: string,
  params: SearchParams
): Promise<{
  songs: Song[];
  source: 'fuseki' | 'local_rdf';
  endpoint: string;
  sparqlQuery: string;
}> {
  let rawSongs: Song[] = [];
  let source: 'fuseki' | 'local_rdf' = 'local_rdf';

  try {
    const response = await fetch(FUSEKI_ENDPOINT, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        Accept: 'application/sparql-results+json',
      },
      body: new URLSearchParams({ query: sparqlQuery }),
      // Timeout 2.5 detik untuk fallback cepat jika Fuseki offline
      signal: AbortSignal.timeout(2500),
    });

    if (response.ok) {
      const result = await response.json();
      const bindings: SparqlResponseBinding[] = result?.results?.bindings || [];

      if (bindings.length > 0) {
        rawSongs = bindings.map((b) => ({
          id: b.song?.value.split('#').pop() || String(Math.random()),
          uri: b.song?.value || '',
          title: b.title?.value || 'Untitled',
          artist: b.artist?.value || 'Unknown',
          composer: b.composer?.value || b.artist?.value || 'Unknown',
          singer: b.singer?.value || b.artist?.value || 'Unknown',
          band: b.band?.value || b.artist?.value || 'Solo Artist',
          album: b.album?.value || '-',
          year: parseInt(b.year?.value || '2000'),
          genre: b.genre?.value || 'Pop',
          origin: b.origin?.value || 'Indonesia',
          whyViralNow: b.whyViralNow?.value || '',
          description: b.description?.value || '',
          coverUrl:
            b.coverUrl?.value ||
            'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?q=80&w=600&auto=format&fit=crop',
          spotifyUrl: b.spotifyUrl?.value || '#',
        }));
        source = 'fuseki';
      }
    }
  } catch {
    // Fuseki offline -> gunakan FALLBACK_SONGS
  }

  // Jika Fuseki belum ada data atau query SPARQL strict mengembalikan 0 karena typo,
  // gunakan dataset lengkap agar fuzzy matching dapat menangkap typo pengguna!
  if (rawSongs.length === 0) {
    rawSongs = [...FALLBACK_SONGS];
    source = 'local_rdf';
  }

  // 1. Filter Genre
  const genreFilter = params.genre;
  let filtered = rawSongs.filter((s) => {
    if (s.year < 1990 || s.year > 2010) return false;
    if (genreFilter && genreFilter !== 'all') {
      if (!s.genre.toLowerCase().includes(genreFilter.toLowerCase())) return false;
    }
    return true;
  });

  // 2. Fuzzy Scoring & Typo Tolerance jika pengguna mengetik query
  const userQuery = (params.query || '').trim();
  if (userQuery) {
    const scoredSongs: { song: Song; score: number }[] = [];

    for (const song of filtered) {
      // Hitung skor kemiripan pada berbagai atribut penting
      const titleScore = calculateFuzzyScore(userQuery, song.title);
      const artistScore = calculateFuzzyScore(userQuery, song.artist);
      const composerScore = calculateFuzzyScore(userQuery, song.composer);
      const singerScore = calculateFuzzyScore(userQuery, song.singer);
      const bandScore = calculateFuzzyScore(userQuery, song.band);
      const albumScore = calculateFuzzyScore(userQuery, song.album);
      const combinedScore = calculateFuzzyScore(
        userQuery,
        `${song.title} ${song.artist} ${song.singer} ${song.band}`
      );

      // Beri bobot tertinggi pada judul lagu dan nama artis/band
      const maxScore = Math.max(
        titleScore * 1.2,
        artistScore * 1.1,
        singerScore * 1.0,
        bandScore * 1.0,
        composerScore * 0.9,
        albumScore * 0.8,
        combinedScore * 1.0
      );

      // Ambang batas toleransi: skor di atas 25 dianggap relevan (mentolerir typo 1-2 huruf)
      if (maxScore >= 25) {
        scoredSongs.push({ song, score: maxScore });
      }
    }

    // Urutkan dari yang skor kemiripannya paling tinggi (paling cocok)
    scoredSongs.sort((a, b) => b.score - a.score);
    filtered = scoredSongs.map((item) => item.song);
  }

  return {
    songs: filtered,
    source,
    endpoint: FUSEKI_ENDPOINT,
    sparqlQuery,
  };
}
