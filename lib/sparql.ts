import { Song, SparqlResponseBinding } from './types';
import { FALLBACK_SONGS } from './fallback-data';

export const FUSEKI_ENDPOINT =
  process.env.NEXT_PUBLIC_FUSEKI_ENDPOINT || 'http://localhost:3030/nostalgia_music/sparql';

export interface SearchParams {
  query?: string;
  era?: string;
  genre?: string;
  year?: number | string;
}

/**
 * Builds SPARQL query for IndoViral Music Search
 */
export function buildSearchQuery(params: SearchParams): string {
  const { query, era, genre, year } = params;

  let filters = `
    FILTER (?year >= 1990 && ?year <= 2010)
  `;

  if (query && query.trim() !== '') {
    const cleanQuery = query.replace(/[\\"]/g, '');
    filters += `
    FILTER (
      regex(?title, "${cleanQuery}", "i") ||
      regex(?artist, "${cleanQuery}", "i") ||
      regex(?album, "${cleanQuery}", "i") ||
      regex(?whyViralNow, "${cleanQuery}", "i")
    )
    `;
  }

  if (era && era !== 'all') {
    filters += `
    FILTER (?era = "${era}")
    `;
  }

  if (genre && genre !== 'all') {
    filters += `
    FILTER (regex(?genre, "${genre}", "i"))
    `;
  }

  if (year && year !== 'all') {
    filters += `
    FILTER (?year = ${parseInt(String(year))})
    `;
  }

  return `
PREFIX schema: <https://schema.org/>
PREFIX ex: <http://indoviral.org/music#>
PREFIX xsd: <http://www.w3.org/2001/XMLSchema#>

SELECT ?song ?title ?artist ?album ?year ?genre ?era ?origin ?whyViralNow ?description ?coverUrl ?spotifyUrl
WHERE {
  ?song a ex:Song ;
        schema:name ?title ;
        schema:byArtist ?artist ;
        schema:inAlbum ?album ;
        schema:datePublished ?year ;
        schema:genre ?genre ;
        ex:era ?era ;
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
 * Executes SPARQL Query against Apache Jena Fuseki with fallback to local RDF triples
 */
export async function executeSparql(sparqlQuery: string, params: SearchParams): Promise<{
  songs: Song[];
  source: 'fuseki' | 'local_rdf';
  endpoint: string;
  sparqlQuery: string;
}> {
  try {
    const response = await fetch(FUSEKI_ENDPOINT, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        'Accept': 'application/sparql-results+json',
      },
      body: new URLSearchParams({ query: sparqlQuery }),
      // Short timeout to fallback quickly if Fuseki isn't running
      signal: AbortSignal.timeout(2500),
    });

    if (response.ok) {
      const result = await response.json();
      const bindings: SparqlResponseBinding[] = result?.results?.bindings || [];

      const songs: Song[] = bindings.map((b) => ({
        id: b.song?.value.split('#').pop() || String(Math.random()),
        uri: b.song?.value || '',
        title: b.title?.value || 'Untitled',
        artist: b.artist?.value || 'Unknown',
        album: b.album?.value || '-',
        year: parseInt(b.year?.value || '2000'),
        genre: b.genre?.value || 'Pop',
        era: (b.era?.value as '1990s' | '2000s') || '2000s',
        origin: b.origin?.value || 'Indonesia',
        whyViralNow: b.whyViralNow?.value || '',
        description: b.description?.value || '',
        coverUrl: b.coverUrl?.value || 'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?q=80&w=600&auto=format&fit=crop',
        spotifyUrl: b.spotifyUrl?.value || '#',
      }));

      return {
        songs,
        source: 'fuseki',
        endpoint: FUSEKI_ENDPOINT,
        sparqlQuery,
      };
    }
  } catch {
    // Fuseki not yet running or connection error -> Fallback seamlessly to local parsed data
  }

  // Local fallback filtering according to SPARQL parameters
  const q = (params.query || '').toLowerCase();
  const eraFilter = params.era;
  const genreFilter = params.genre;
  const yearFilter = params.year ? parseInt(String(params.year)) : null;

  const songs = FALLBACK_SONGS.filter((s) => {
    if (s.year < 1990 || s.year > 2010) return false;
    if (q) {
      const match =
        s.title.toLowerCase().includes(q) ||
        s.artist.toLowerCase().includes(q) ||
        s.album.toLowerCase().includes(q) ||
        s.whyViralNow.toLowerCase().includes(q);
      if (!match) return false;
    }
    if (eraFilter && eraFilter !== 'all' && s.era !== eraFilter) return false;
    if (genreFilter && genreFilter !== 'all' && !s.genre.toLowerCase().includes(genreFilter.toLowerCase())) return false;
    if (yearFilter && !isNaN(yearFilter) && s.year !== yearFilter) return false;
    return true;
  });

  return {
    songs,
    source: 'local_rdf',
    endpoint: FUSEKI_ENDPOINT,
    sparqlQuery,
  };
}
