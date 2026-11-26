'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { Song } from '@/lib/types';
import { FALLBACK_SONGS } from '@/lib/fallback-data';
import { calculateFuzzyScore } from '@/lib/fuzzy';
import { getArtistPhoto } from '@/lib/artist-photos';

export default function HomePage() {
  const [query, setQuery] = useState('');
  const [selectedGenre, setSelectedGenre] = useState('all');
  const [songs, setSongs] = useState<Song[]>(FALLBACK_SONGS);
  const [activeSongDetail, setActiveSongDetail] = useState<Song | null>(null);
  const [loading, setLoading] = useState(false);

  // 5 Genre sesuai permintaan: Pop, Romantis, Rock, Slow, Melayu
  const genres = [
    { id: 'all', label: 'Semua' },
    { id: 'Pop', label: 'Pop' },
    { id: 'Romantis', label: 'Romantis' },
    { id: 'Rock', label: 'Rock' },
    { id: 'Slow', label: 'Slow' },
    { id: 'Melayu', label: 'Melayu' },
  ];

  // Fetch hasil pencarian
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
        }
      } catch {
        // Fallback lokal
        let filtered = FALLBACK_SONGS.filter((s) => {
          if (selectedGenre !== 'all' && s.genre.toLowerCase() !== selectedGenre.toLowerCase()) {
            return false;
          }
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
      {/* 1. HEADER SEDERHANA */}
      <header className="border-b border-slate-800 bg-slate-900 sticky top-0 z-30">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between">
          <span className="text-base font-semibold text-white tracking-tight">
            Indo Viral Old (1990 - 2010)
          </span>
          <span className="text-xs text-slate-400">
            {songs.length} Lagu
          </span>
        </div>
      </header>

      {/* 2. AREA UTAMA */}
      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-8 w-full flex-1">
        {/* TULISAN DI ATAS TEMPAT PENCARIAN SESUAI PERMINTAAN */}
        <div className="max-w-2xl mx-auto text-center mb-6">
          <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
            Indo Viral Old (1990 - 2010)
          </h1>
          <p className="mt-1 text-xs text-slate-400">
            Pencarian lagu-lagu hits Indonesia era 1990 sampai 2010
          </p>
        </div>

        {/* INPUT PENCARIAN POLOS */}
        <div className="max-w-2xl mx-auto mb-6">
          <div className="relative">
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Cari lagu, penyanyi, atau band..."
              className="w-full pl-10 pr-10 py-2.5 bg-slate-800 border border-slate-700 rounded-lg text-white placeholder-slate-400 text-sm focus:outline-none focus:border-slate-500 transition"
            />
            <div className="absolute left-3.5 top-3 text-slate-400">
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
                className="absolute right-3.5 top-2.5 text-slate-400 hover:text-white transition"
              >
                ✕
              </button>
            )}
          </div>
        </div>

        {/* FILTER 5 GENRE: Pop, Romantis, Rock, Slow, Melayu */}
        <div className="max-w-2xl mx-auto mb-8 flex items-center justify-center flex-wrap gap-2">
          {genres.map((g) => {
            const active = selectedGenre === g.id;
            return (
              <button
                key={g.id}
                onClick={() => setSelectedGenre(g.id)}
                className={`px-4 py-1.5 rounded-lg text-xs transition cursor-pointer border ${
                  active
                    ? 'bg-slate-100 text-slate-900 font-semibold border-slate-200'
                    : 'bg-slate-800 text-slate-300 border-slate-700 hover:bg-slate-700'
                }`}
              >
                {g.label}
              </button>
            );
          })}
        </div>

        {/* 3. DAFTAR KARTU LAGU */}
        {loading ? (
          <div className="text-center py-16 text-slate-400 text-sm">
            Memuat lagu...
          </div>
        ) : songs.length === 0 ? (
          <div className="border border-slate-800 rounded-xl p-8 text-center bg-slate-850/50 max-w-md mx-auto">
            <p className="text-sm font-semibold text-white mb-1">Lagu Tidak Ditemukan</p>
            <button
              onClick={() => {
                setQuery('');
                setSelectedGenre('all');
              }}
              className="mt-3 px-3 py-1.5 bg-slate-700 hover:bg-slate-600 text-white text-xs rounded-md transition"
            >
              Reset
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {songs.map((song) => {
              // Foto dibuat sama untuk band/penyanyi yang sama
              const artistImg = getArtistPhoto(song.artist);

              return (
                <div
                  key={song.id}
                  onClick={() => setActiveSongDetail(song)}
                  className="bg-slate-800/60 hover:bg-slate-800 border border-slate-700/70 hover:border-slate-600 rounded-xl p-3.5 transition cursor-pointer flex flex-col justify-between"
                >
                  <div>
                    {/* FOTO BAND / PENYANYI (SAMA UNTUK ARTIS YANG SAMA) */}
                    <div className="w-full h-44 rounded-lg overflow-hidden bg-slate-900 mb-3 relative">
                      <img
                        src={artistImg}
                        alt={song.artist}
                        className="w-full h-full object-cover"
                        loading="lazy"
                      />
                      <div className="absolute top-2 right-2 bg-slate-900/80 px-2 py-0.5 rounded text-[10px] text-slate-200 font-medium border border-slate-700/60">
                        {song.year}
                      </div>
                      <div className="absolute bottom-2 left-2 bg-slate-900/80 px-2 py-0.5 rounded text-[10px] text-slate-300 font-medium border border-slate-700/60">
                        {song.genre}
                      </div>
                    </div>

                    {/* JUDUL & ARTIS */}
                    <h3 className="font-semibold text-white text-base leading-snug truncate">
                      {song.title}
                    </h3>
                    <p className="text-xs text-slate-300 truncate mt-0.5">
                      {song.artist}
                    </p>

                    {/* METADATA */}
                    <div className="mt-2.5 pt-2 border-t border-slate-700/60 text-[11px] text-slate-400 space-y-0.5">
                      <div className="truncate">
                        <span className="text-slate-400">Pencipta: </span>
                        <span className="text-slate-200">{song.composer}</span>
                      </div>
                    </div>
                  </div>

                  {/* LIHAT DETAIL */}
                  <div className="mt-3 pt-2 text-[11px] text-slate-400 hover:text-white flex items-center justify-between">
                    <span>Detail lagu</span>
                    <span>&rarr;</span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>

      {/* 4. MODAL DETAIL LAGU */}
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

            {/* HEADER DETAIL */}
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
                  Penyanyi/Band: <span className="font-semibold text-white">{activeSongDetail.artist}</span> • Album: &quot;{activeSongDetail.album}&quot;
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

            {/* ALASAN MASIH HITS */}
            <div className="mb-4 bg-slate-900/50 border border-slate-700/60 p-3 rounded-lg text-xs">
              <span className="font-semibold text-slate-200 block mb-0.5">
                Kenapa Masih Hits Sekarang:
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
                  Tidak ada lagu lain dari artis ini.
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

            {/* FOOTER MODAL */}
            <div className="border-t border-slate-700 pt-3 flex items-center justify-end text-xs">
              <a
                href={activeSongDetail.spotifyUrl}
                target="_blank"
                rel="noreferrer"
                className="px-3 py-1.5 rounded-md bg-emerald-600 hover:bg-emerald-500 text-white font-medium transition inline-flex items-center gap-1.5"
              >
                <span>Putar di Spotify</span>
                <span>↗</span>
              </a>
            </div>
          </div>
        </div>
      )}

      {/* 5. FOOTER */}
      <footer className="border-t border-slate-800 bg-slate-900 py-4 text-center text-xs text-slate-400">
        <p>&copy; 2026 Indo Viral Old (1990 - 2010)</p>
      </footer>
    </div>
  );
}
