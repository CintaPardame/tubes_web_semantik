export interface Song {
  id: string;
  uri: string;
  title: string;
  artist: string;
  album: string;
  year: number;
  genre: string;
  era: '1990s' | '2000s';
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
  album?: { value: string };
  year?: { value: string };
  genre?: { value: string };
  era?: { value: string };
  origin?: { value: string };
  whyViralNow?: { value: string };
  description?: { value: string };
  coverUrl?: { value: string };
  spotifyUrl?: { value: string };
}
