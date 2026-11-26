export interface Song {
  id: string;
  uri: string;
  title: string;
  artist: string;
  composer: string;
  singer: string;
  band: string;
  album: string;
  year: number;
  genre: string;
  origin: string;
  whyViralNow: string;
  description: string;
  coverUrl: string;
  spotifyUrl: string;
}

export interface SparqlResponseBinding {
  song?: { value: string };
  title?: { value: string };
  artist?: { value: string };
  composer?: { value: string };
  singer?: { value: string };
  band?: { value: string };
  album?: { value: string };
  year?: { value: string };
  genre?: { value: string };
  origin?: { value: string };
  whyViralNow?: { value: string };
  description?: { value: string };
  coverUrl?: { value: string };
  spotifyUrl?: { value: string };
}

export interface SparqlQueryFilter {
  keyword?: string;
  genre?: string;
  limit?: number;
}
