'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { Song } from '@/lib/types';
import { buildSearchQuery } from '@/lib/sparql';
import { FALLBACK_SONGS } from '@/lib/fallback-data';
import { calculateFuzzyScore } from '@/lib/fuzzy';
import { getArtistPhoto } from '@/lib/artist-photos';

export default function HomePage() {
  const [query, setQuery] = useState('');
  const [selectedGenre, setSelectedGenre] = useState('all');
  const [songs, setSongs] = useState<Song[]>(FALLBACK_SONGS);
  const [dataSource, setDataSource] = useState<'fuseki' | 'local_rdf'>('local_rdf');
  const [showSparqlModal, setShowSparqlModal] = useState(false);
  const [activeSongDetail, setActiveSongDetail] = useState<Song | null>(null);
  const [activeRdfView, setActiveRdfView] = useState(false);
  const [loading, setLoading] = useState(false);

  // Daftar genre musik
  const genres = [
    { id: 'all', label: 'Semua Genre' },
    { id: 'Pop Rock', label: 'Pop Rock' },
    { id: 'Pop', label: 'Pop' },
    { id: 'Pop Melayu', label: 'Pop Melayu' },
    { id: 'Alternative Rock', label: 'Alternative Rock' },
    { id: 'Pop Ballad', label: 'Pop Ballad' },
    { id: 'Pop Romantis', label: 'Pop Romantis' },
    { id: 'Slow Rock', label: 'Slow Rock' },
    { id: 'Ska Rock', label: 'Ska Rock' },
    { id: 'Retro Pop', label: 'Retro Pop' },
    { id: 'R&B / Soul', label: 'R&B / Soul' },
    { id: 'Hard Rock', label: 'Hard Rock' },
    { id: 'Pop Komedi', label: 'Pop Komedi' },
  ];

  // SPARQL Query yang di-generate live
  const currentSparqlQuery = useMemo(() => {
    return buildSearchQuery({
      query,
      genre: selectedGenre,
    });
  }, [query, selectedGenre]);

  // Fetch hasil pencarian dengan toleransi salah ketik (Fuzzy Typo-Tolerance)
  useEffect(() => {
    const fetchResults = async () => {
      setLoading(true);
      try {
        const params = new URLSearchParams();
        if (query) params.append('q', query);
        if (selectedGenre !== 'all') params.append('genre', selectedGenre);

        const res = await fetch(`/api/sparql?${params.toString()}`);
        if (res.ok) {
          const json = await res.json();
          setSongs(json.data || []);
          setDataSource(json.source || 'local_rdf');
        }
      } catch {
        // Fallback pencarian lokal jika fetch gagal
        let filtered = FALLBACK_SONGS.filter((s) => {
          if (s.year < 1990 || s.year > 2010) return false;
          if (selectedGenre !== 'all' && !s.genre.toLowerCase().includes(selectedGenre.toLowerCase())) return false;
          return true;
        });

        if (query.trim()) {
          const scored = filtered
            .map((s) => ({
              song: s,
              score: Math.max(
                calculateFuzzyScore(query, s.title) * 1.2,
                calculateFuzzyScore(query, s.artist) * 1.1,
                calculateFuzzyScore(query, s.singer) * 1.0,
                calculateFuzzyScore(query, s.band) * 1.0,
                calculateFuzzyScore(query, s.composer) * 0.9,
                calculateFuzzyScore(query, s.album) * 0.8
              ),
            }))
            .filter((item) => item.score >= 25)
            .sort((a, b) => b.score - a.score);

          filtered = scored.map((item) => item.song);
        }

        setSongs(filtered);
        setDataSource('local_rdf');
      } finally {
        setLoading(false);
      }
    };

    const timer = setTimeout(fetchResults, 200);
    return () => clearTimeout(timer);
  }, [query, selectedGenre]);

  // Rekomendasi lagu dari PENYANYI / BAND YANG SAMA
  const sameArtistRecommendations = useMemo(() => {
    if (!activeSongDetail) return [];
    return FALLBACK_SONGS.filter(
      (s) =>
        s.id !== activeSongDetail.id &&
        (s.artist.toLowerCase() === activeSongDetail.artist.toLowerCase() ||
          s.singer.toLowerCase() === activeSongDetail.singer.toLowerCase() ||
          (s.band !== 'Solo Artist' && s.band.toLowerCase() === activeSongDetail.band.toLowerCase()))
    ).slice(0, 4);
  }, [activeSongDetail]);

  // Rekomendasi lagu dari GENRE YANG SAMA
  const sameGenreRecommendations = useMemo(() => {
    if (!activeSongDetail) return [];
    return FALLBACK_SONGS.filter(
      (s) =>
        s.id !== activeSongDetail.id &&
        s.genre.toLowerCase() === activeSongDetail.genre.toLowerCase() &&
        s.artist.toLowerCase() !== activeSongDetail.artist.toLowerCase()
    ).slice(0, 4);
  }, [activeSongDetail]);

  return (
    <div className="min-h-screen bg-slate-900 text-slate-100 flex flex-col justify-between font-sans">
      {/* 1. HEADER (DESAIN POLOS & BERSIH) */}
      <header className="border-b border-slate-800 bg-slate-900/95 sticky top-0 z-30">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <span className="text-lg font-bold text-white tracking-tight">
              IndoViral <span className="text-xs font-normal text-slate-400">1990–2010</span>
            </span>
            <span className="hidden sm:inline-block text-xs px-2 py-0.5 rounded bg-slate-800 text-slate-400 border border-slate-700">
              Web Semantik
            </span>
          </div>

          <div className="flex items-center space-x-3 text-xs">
            {/* Status Sumber Data */}
            <div className="flex items-center space-x-2 px-2.5 py-1 rounded-md bg-slate-800/80 border border-slate-700/60 text-slate-300">
              <span
                className={`w-2 h-2 rounded-full ${
                  dataSource === 'fuseki' ? 'bg-emerald-400' : 'bg-amber-400'
                }`}
              />
              <span>{dataSource === 'fuseki' ? 'Fuseki Live' : 'RDF Lokal'}</span>
            </div>

            {/* Tombol Lihat SPARQL Query */}
            <button
              onClick={() => setShowSparqlModal(true)}
              className="px-3 py-1 rounded-md bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 font-medium transition cursor-pointer"
            >
              SPARQL Query
            </button>
          </div>
        </div>
      </header>

      {/* 2. AREA UTAMA */}
      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-8 w-full flex-1">
        {/* JUDUL UTAMA (TENANG & POLOS) */}
        <div className="max-w-2xl mx-auto text-center mb-8">
          <h1 className="text-2xl sm:text-3xl font-bold text-white">
            Pencarian Lagu Indonesia (1990 - 2010)
          </h1>
          <p className="mt-2 text-sm text-slate-400">
            Katalog 60 lagu legendaris era 90-an dan 2000-an berbasis RDF & SPARQL.
          </p>
        </div>

        {/* INPUT PENCARIAN (POLOS & ELEGAN) */}
        <div className="max-w-2xl mx-auto mb-6">
          <div className="relative">
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Cari judul lagu, penyanyi, pencipta, atau band..."
              className="w-full pl-10 pr-10 py-3 bg-slate-800/90 border border-slate-700 rounded-xl text-white placeholder-slate-400 text-sm focus:outline-none focus:border-slate-500 focus:ring-1 focus:ring-slate-500 transition"
            />
            <div className="absolute left-3.5 top-3.5 text-slate-400">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth="2"
                  d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
                />
              </svg>
            </div>
            {query && (
              <button
                onClick={() => setQuery('')}
                className="absolute right-3.5 top-3 text-slate-400 hover:text-white transition"
              >
                ✕
              </button>
            )}
          </div>
          <p className="mt-1.5 text-[11px] text-slate-400">
            * Mendukung toleransi salah ketik (typo). Contoh: &quot;shela on 7&quot;, &quot;kngn dewa&quot;, &quot;peterpen&quot;.
          </p>
        </div>

        {/* FILTER GENRE (CHIPS POLOS) */}
        <div className="mb-6">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs text-slate-400 font-medium">Pilih Genre:</span>
            <span className="text-xs text-slate-400 font-medium">{songs.length} lagu ditemukan</span>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {genres.map((g) => {
              const active = selectedGenre === g.id;
              return (
                <button
                  key={g.id}
                  onClick={() => setSelectedGenre(g.id)}
                  className={`px-3 py-1 rounded-lg text-xs transition cursor-pointer border ${
                    active
                      ? 'bg-slate-200 text-slate-900 font-semibold border-slate-300'
                      : 'bg-slate-800/80 text-slate-300 border-slate-700 hover:bg-slate-700'
                  }`}
                >
                  {g.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* 3. DAFTAR KARTU LAGU (FOTO BAND / PENYANYI) */}
        {loading ? (
          <div className="text-center py-16 text-slate-400 text-sm">
            Memuat data lagu...
          </div>
        ) : songs.length === 0 ? (
          <div className="border border-slate-800 rounded-xl p-8 text-center bg-slate-850/50 max-w-md mx-auto">
            <p className="text-sm font-semibold text-white mb-1">Lagu Tidak Ditemukan</p>
            <p className="text-xs text-slate-400 mb-3">
              Coba gunakan kata kunci lain atau pilih &apos;Semua Genre&apos;.
            </p>
            <button
              onClick={() => {
                setQuery('');
                setSelectedGenre('all');
              }}
              className="px-3 py-1.5 bg-slate-700 hover:bg-slate-600 text-white text-xs rounded-md transition"
            >
              Reset
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {songs.map((song) => {
              const artistImg = getArtistPhoto(song.artist);

              return (
                <div
                  key={song.id}
                  onClick={() => {
                    setActiveSongDetail(song);
                    setActiveRdfView(false);
                  }}
                  className="bg-slate-800/60 hover:bg-slate-800 border border-slate-700/70 hover:border-slate-600 rounded-xl p-3.5 transition cursor-pointer flex flex-col justify-between"
                >
                  <div>
                    {/* FOTO BAND / PENYANYI */}
                    <div className="w-full h-44 rounded-lg overflow-hidden bg-slate-900 mb-3 relative">
                      <img
                        src={artistImg}
                        alt={`Foto ${song.artist}`}
                        className="w-full h-full object-cover"
                        loading="lazy"
                      />
                      <div className="absolute bottom-2 left-2 bg-slate-900/80 backdrop-blur-sm px-2 py-0.5 rounded text-[10px] text-slate-300 font-medium border border-slate-700/60">
                        {song.artist}
                      </div>
                      <div className="absolute top-2 right-2 bg-slate-900/80 backdrop-blur-sm px-2 py-0.5 rounded text-[10px] text-slate-200 font-medium border border-slate-700/60">
                        {song.year}
                      </div>
                    </div>

                    {/* JUDUL & ARTIS */}
                    <h3 className="font-semibold text-white text-base leading-snug truncate">
                      {song.title}
                    </h3>
                    <p className="text-xs text-slate-300 truncate mt-0.5">
                      {song.artist}
                    </p>

                    {/* METADATA SEDERHANA */}
                    <div className="mt-2.5 pt-2 border-t border-slate-700/60 text-[11px] text-slate-400 space-y-0.5">
                      <div className="truncate">
                        <span className="text-slate-400">Pencipta: </span>
                        <span className="text-slate-200">{song.composer}</span>
                      </div>
                      <div className="truncate">
                        <span className="text-slate-400">Genre: </span>
                        <span className="text-slate-200">{song.genre}</span>
                      </div>
                    </div>
                  </div>

                  {/* TOMBOL LIHAT DETAIL */}
                  <div className="mt-3 pt-2 text-[11px] text-slate-400 hover:text-white flex items-center justify-between">
                    <span>Lihat detail & rekomendasi</span>
                    <span>&rarr;</span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>

      {/* 4. MODAL DETAIL LAGU (POLOS, BERSIH & RAPI) */}
      {activeSongDetail && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-xs">
          <div className="bg-slate-800 border border-slate-700 rounded-xl max-w-2xl w-full p-5 sm:p-6 max-h-[90vh] overflow-y-auto shadow-xl relative">
            {/* TOMBOL TUTUP */}
            <button
              onClick={() => setActiveSongDetail(null)}
              className="absolute top-4 right-4 w-7 h-7 rounded-md bg-slate-700 hover:bg-slate-600 text-slate-300 hover:text-white flex items-center justify-center text-xs transition cursor-pointer"
            >
              ✕
            </button>

            {/* HEADER DETAIL DENGAN FOTO BAND/PENYANYI */}
            <div className="flex flex-col sm:flex-row gap-4 items-start mb-5">
              <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-lg overflow-hidden bg-slate-900 shrink-0 border border-slate-700">
                <img
                  src={getArtistPhoto(activeSongDetail.artist)}
                  alt={activeSongDetail.artist}
                  className="w-full h-full object-cover"
                />
              </div>

              <div className="flex-1">
                <div className="flex items-center gap-2 mb-1 text-xs">
                  <span className="px-2 py-0.5 rounded bg-slate-700 text-slate-200">
                    {activeSongDetail.genre}
                  </span>
                  <span className="text-slate-400">
                    Tahun {activeSongDetail.year}
                  </span>
                </div>

                <h2 className="text-xl sm:text-2xl font-bold text-white">
                  {activeSongDetail.title}
                </h2>
                <p className="text-xs text-slate-300 mt-0.5">
                  Oleh: <span className="font-semibold text-white">{activeSongDetail.artist}</span> • Album: &quot;{activeSongDetail.album}&quot;
                </p>

                <p className="text-xs text-slate-300 mt-2 leading-relaxed">
                  {activeSongDetail.description}
                </p>
              </div>
            </div>

            {/* TABEL ATRIBUT LENGKAP */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 mb-4 bg-slate-900/70 p-3 rounded-lg border border-slate-700/60 text-xs">
              <div>
                <span className="text-[11px] text-slate-400 block">Pencipta Lagu:</span>
                <span className="font-medium text-slate-200">{activeSongDetail.composer}</span>
              </div>
              <div>
                <span className="text-[11px] text-slate-400 block">Penyanyi / Vokalis:</span>
                <span className="font-medium text-slate-200">{activeSongDetail.singer}</span>
              </div>
              <div>
                <span className="text-[11px] text-slate-400 block">Band / Grup Musik:</span>
                <span className="font-medium text-slate-200">{activeSongDetail.band}</span>
              </div>
              <div>
                <span className="text-[11px] text-slate-400 block">Tahun Rilis:</span>
                <span className="font-medium text-slate-200">{activeSongDetail.year}</span>
              </div>
              <div>
                <span className="text-[11px] text-slate-400 block">Genre:</span>
                <span className="font-medium text-slate-200">{activeSongDetail.genre}</span>
              </div>
              <div>
                <span className="text-[11px] text-slate-400 block">Kota Asal:</span>
                <span className="font-medium text-slate-200">{activeSongDetail.origin}</span>
              </div>
            </div>

            {/* ALASAN MASIH VIRAL */}
            <div className="mb-4 bg-slate-900/50 border border-slate-700/60 p-3 rounded-lg text-xs">
              <span className="font-semibold text-slate-200 block mb-0.5">
                Kenapa Masih Viral & Hits Sekarang:
              </span>
              <p className="text-slate-300 leading-relaxed">
                {activeSongDetail.whyViralNow}
              </p>
            </div>

            {/* REKOMENDASI 1: PENYANYI / BAND YANG SAMA */}
            <div className="mb-4">
              <h4 className="text-xs font-semibold text-slate-300 mb-2">
                Lagu Lain dari Penyanyi / Band yang Sama:
              </h4>

              {sameArtistRecommendations.length === 0 ? (
                <p className="text-xs text-slate-400 italic">
                  Tidak ada lagu lain dari artis ini dalam katalog 1990-2010.
                </p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {sameArtistRecommendations.map((rec) => (
                    <div
                      key={rec.id}
                      onClick={() => setActiveSongDetail(rec)}
                      className="p-2.5 bg-slate-900/60 hover:bg-slate-700/60 rounded-lg border border-slate-700/60 transition cursor-pointer flex items-center justify-between"
                    >
                      <div className="truncate">
                        <p className="text-xs font-semibold text-white truncate">{rec.title}</p>
                        <p className="text-[11px] text-slate-400 truncate">
                          Tahun {rec.year} • {rec.genre}
                        </p>
                      </div>
                      <span className="text-xs text-slate-400 ml-2">&rarr;</span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* REKOMENDASI 2: GENRE YANG SAMA */}
            <div className="mb-4">
              <h4 className="text-xs font-semibold text-slate-300 mb-2">
                Rekomendasi Lagu dengan Genre yang Sama ({activeSongDetail.genre}):
              </h4>

              {sameGenreRecommendations.length === 0 ? (
                <p className="text-xs text-slate-400 italic">
                  Belum ada lagu lain dalam genre ini.
                </p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {sameGenreRecommendations.map((rec) => (
                    <div
                      key={rec.id}
                      onClick={() => setActiveSongDetail(rec)}
                      className="p-2.5 bg-slate-900/60 hover:bg-slate-700/60 rounded-lg border border-slate-700/60 transition cursor-pointer flex items-center justify-between"
                    >
                      <div className="truncate">
                        <p className="text-xs font-semibold text-white truncate">{rec.title}</p>
                        <p className="text-[11px] text-slate-400 truncate">
                          {rec.artist} • {rec.year}
                        </p>
                      </div>
                      <span className="text-xs text-slate-400 ml-2">&rarr;</span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* FOOTER MODAL (SPOTIFY & TOGGLE RDF) */}
            <div className="border-t border-slate-700 pt-3 flex items-center justify-between text-xs">
              <a
                href={activeSongDetail.spotifyUrl}
                target="_blank"
                rel="noreferrer"
                className="px-3 py-1.5 rounded-md bg-emerald-600 hover:bg-emerald-500 text-white font-medium transition inline-flex items-center gap-1.5"
              >
                <span>Putar di Spotify</span>
                <span>↗</span>
              </a>

              <button
                onClick={() => setActiveRdfView(!activeRdfView)}
                className="text-slate-400 hover:text-slate-200 transition cursor-pointer"
              >
                {activeRdfView ? 'Tutup Triples RDF' : 'Lihat Triples RDF'}
              </button>
            </div>

            {/* TRIPLE RDF PREVIEW */}
            {activeRdfView && (
              <div className="mt-3 bg-slate-900 p-3 rounded-lg border border-slate-700 text-[11px] font-mono text-slate-300 overflow-x-auto space-y-1">
                <div>&lt;{activeSongDetail.uri}&gt; a ex:Song, schema:MusicRecording .</div>
                <div>&lt;{activeSongDetail.uri}&gt; schema:name &quot;{activeSongDetail.title}&quot; .</div>
                <div>&lt;{activeSongDetail.uri}&gt; schema:byArtist &quot;{activeSongDetail.artist}&quot; .</div>
                <div>&lt;{activeSongDetail.uri}&gt; schema:composer &quot;{activeSongDetail.composer}&quot; .</div>
                <div>&lt;{activeSongDetail.uri}&gt; ex:singer &quot;{activeSongDetail.singer}&quot; .</div>
                <div>&lt;{activeSongDetail.uri}&gt; ex:band &quot;{activeSongDetail.band}&quot; .</div>
                <div>&lt;{activeSongDetail.uri}&gt; schema:datePublished &quot;{activeSongDetail.year}&quot;^^xsd:gYear .</div>
                <div>&lt;{activeSongDetail.uri}&gt; schema:genre &quot;{activeSongDetail.genre}&quot; .</div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* 5. MODAL SPARQL QUERY (BERSIH) */}
      {showSparqlModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-xs">
          <div className="bg-slate-800 border border-slate-700 rounded-xl max-w-2xl w-full p-5 shadow-xl relative">
            <div className="flex items-center justify-between mb-3 pb-2 border-b border-slate-700">
              <h3 className="font-semibold text-white text-sm">Syntax SPARQL 1.1 Query</h3>
              <button
                onClick={() => setShowSparqlModal(false)}
                className="text-slate-400 hover:text-white transition"
              >
                ✕
              </button>
            </div>

            <pre className="p-3 bg-slate-900 rounded-lg text-xs font-mono text-slate-200 border border-slate-700 overflow-x-auto max-h-72">
              {currentSparqlQuery}
            </pre>

            <div className="mt-3 flex justify-end">
              <button
                onClick={() => {
                  navigator.clipboard.writeText(currentSparqlQuery);
                  alert('Query SPARQL berhasil disalin!');
                }}
                className="px-3 py-1.5 bg-slate-700 hover:bg-slate-600 text-white text-xs rounded-md transition"
              >
                Salin Query
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 6. FOOTER */}
      <footer className="border-t border-slate-800 bg-slate-900 py-4 text-center text-xs text-slate-400">
        <p>&copy; 2026 IndoViral Music Search • Tugas Besar Web Semantik</p>
      </footer>
    </div>
  );
}
