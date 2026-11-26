'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { Song } from '@/lib/types';
import { buildSearchQuery } from '@/lib/sparql';
import { FALLBACK_SONGS } from '@/lib/fallback-data';
import { calculateFuzzyScore } from '@/lib/fuzzy';

export default function HomePage() {
  const [query, setQuery] = useState('');
  const [selectedGenre, setSelectedGenre] = useState('all');
  const [songs, setSongs] = useState<Song[]>(FALLBACK_SONGS);
  const [dataSource, setDataSource] = useState<'fuseki' | 'local_rdf'>('local_rdf');
  const [showSparqlModal, setShowSparqlModal] = useState(false);
  const [activeSongDetail, setActiveSongDetail] = useState<Song | null>(null);
  const [activeRdfView, setActiveRdfView] = useState(false);
  const [loading, setLoading] = useState(false);

  // Daftar genre unik dari dataset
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

  // SPARQL Query yang di-generate secara live berdasarkan filter aktif
  const currentSparqlQuery = useMemo(() => {
    return buildSearchQuery({
      query,
      genre: selectedGenre,
    });
  }, [query, selectedGenre]);

  // Fetch hasil pencarian (via API route yang menghubungkan ke Fuseki / fallback dengan Fuzzy Typo-Tolerance)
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
        // Fallback local fuzzy matching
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

  // Rekomendasi lagu berdasarkan PENYANYI / BAND YANG SAMA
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

  // Rekomendasi lagu berdasarkan GENRE YANG SAMA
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
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col justify-between selection:bg-emerald-500 selection:text-black">
      {/* 1. HEADER & NAVIGATION BAR */}
      <header className="sticky top-0 z-30 border-b border-slate-800/80 bg-slate-950/90 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-emerald-500 to-teal-400 flex items-center justify-center shadow-lg shadow-emerald-500/20">
              <svg className="w-5 h-5 text-slate-950" fill="currentColor" viewBox="0 0 24 24">
                <path d="M12 3v10.55c-.59-.34-1.27-.55-2-.55-2.21 0-4 1.79-4 4s1.79 4 4 4 4-1.79 4-4V7h4V3h-6z" />
              </svg>
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <span className="text-xl font-bold tracking-tight text-white">IndoViral</span>
                <span className="text-xs px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 font-semibold border border-emerald-500/30">
                  1990 - 2010
                </span>
              </div>
              <p className="text-[11px] text-slate-400">Semantic Music Search Engine • RDF & SPARQL</p>
            </div>
          </div>

          <div className="flex items-center space-x-3">
            {/* Status Indicator Apache Jena Fuseki */}
            <div className="hidden sm:flex items-center space-x-2 px-3 py-1.5 rounded-full bg-slate-900 border border-slate-800 text-xs">
              <span
                className={`w-2 h-2 rounded-full ${
                  dataSource === 'fuseki' ? 'bg-emerald-400 animate-pulse' : 'bg-amber-400'
                }`}
              />
              <span className="text-slate-300">
                {dataSource === 'fuseki' ? 'Fuseki Live (Online)' : 'Dataset RDF (Local)'}
              </span>
            </div>

            {/* Tombol Lihat SPARQL Query */}
            <button
              onClick={() => setShowSparqlModal(true)}
              className="flex items-center space-x-2 px-3.5 py-1.5 rounded-lg bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 text-xs font-medium transition cursor-pointer"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth="2"
                  d="M10 20l4-16m4 4l4 4-4 4M6 16l-4-4 4-4"
                />
              </svg>
              <span>Live SPARQL Query</span>
            </button>
          </div>
        </div>
      </header>

      {/* 2. MAIN HERO & SEARCH CONTROLS */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 w-full flex-1">
        {/* HERO TITLE */}
        <div className="text-center max-w-3xl mx-auto mb-8">
          <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight text-white">
            Pencarian Lagu Viral Indonesia{' '}
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-400 to-teal-300">
              (1990 - 2010)
            </span>
          </h1>
          <p className="mt-3 text-sm sm:text-base text-slate-400">
            Temukan lagu legendaris era 90-an & 2000-an yang tetap hits sampai sekarang. Dilengkapi pencarian cerdas{' '}
            <span className="text-emerald-400 font-medium">Toleran Typo (Fuzzy Search)</span> dan relasi semantik RDF/SPARQL.
          </p>
        </div>

        {/* SEARCH INPUT BAR */}
        <div className="max-w-2xl mx-auto mb-6">
          <div className="relative">
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Cari lagu, penyanyi, pencipta, band, atau album (tetap ketemu walau typo)..."
              className="w-full pl-12 pr-10 py-3.5 bg-slate-900 border border-slate-700/80 rounded-2xl text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/50 focus:border-emerald-500 shadow-xl text-sm transition"
            />
            <div className="absolute left-4 top-3.5 text-slate-400">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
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
                className="absolute right-4 top-3.5 text-slate-400 hover:text-white transition"
              >
                ✕
              </button>
            )}
          </div>

          <div className="flex items-center justify-between mt-2 px-1 text-[11px] text-slate-500">
            <span className="flex items-center gap-1.5 text-emerald-400/90 font-medium">
              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 10V3L4 14h7v7l9-11h-7z" />
              </svg>
              Typo-Tolerance Aktif (Levenshtein & Fuzzy Match)
            </span>
            <span>Contoh: &quot;shela on 7&quot;, &quot;kngn dewa&quot;, &quot;terllu manis&quot;, &quot;peterpen&quot;</span>
          </div>
        </div>

        {/* GENRE FILTER CHIPS (TIDAK ADA PEMBAGIAN TAHUN, SEMUA DIGABUNG) */}
        <div className="mb-8">
          <div className="flex items-center justify-between mb-2.5">
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
              Filter Berdasarkan Genre Musik:
            </span>
            <span className="text-xs text-slate-400 font-medium">
              Menampilkan {songs.length} lagu (Periode 1990 - 2010)
            </span>
          </div>
          <div className="flex flex-wrap gap-2">
            {genres.map((g) => {
              const active = selectedGenre === g.id;
              return (
                <button
                  key={g.id}
                  onClick={() => setSelectedGenre(g.id)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-medium transition cursor-pointer border ${
                    active
                      ? 'bg-emerald-500 text-slate-950 font-bold border-emerald-400 shadow-md shadow-emerald-500/20'
                      : 'bg-slate-900/90 text-slate-300 border-slate-800 hover:border-slate-700 hover:bg-slate-800'
                  }`}
                >
                  {g.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* 3. SONG RESULTS GRID */}
        {loading ? (
          <div className="flex flex-col items-center justify-center py-20">
            <div className="w-10 h-10 border-4 border-emerald-500/20 border-t-emerald-500 rounded-full animate-spin mb-4" />
            <p className="text-sm text-slate-400">Mengeksekusi SPARQL Query & Analisis Fuzzy...</p>
          </div>
        ) : songs.length === 0 ? (
          <div className="bg-slate-900/50 border border-slate-800 rounded-2xl p-12 text-center max-w-lg mx-auto">
            <div className="w-16 h-16 bg-slate-800 rounded-full flex items-center justify-center mx-auto mb-4 text-slate-500">
              <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 19V6l12-3v13M9 19c0 1.105-1.343 2-3 2s-3-.895-3-2 1.343-2 3-2 3 .895 3 2zm12-3c0 1.105-1.343 2-3 2s-3-.895-3-2 1.343-2 3-2 3 .895 3 2zM9 10l12-3" />
              </svg>
            </div>
            <h3 className="text-lg font-bold text-white mb-1">Lagu Tidak Ditemukan</h3>
            <p className="text-xs text-slate-400 mb-4">
              Coba gunakan kata kunci lain atau pilih filter &apos;Semua Genre&apos;.
            </p>
            <button
              onClick={() => {
                setQuery('');
                setSelectedGenre('all');
              }}
              className="px-4 py-2 bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-semibold rounded-lg transition"
            >
              Reset Pencarian
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-5">
            {songs.map((song) => (
              <div
                key={song.id}
                onClick={() => {
                  setActiveSongDetail(song);
                  setActiveRdfView(false);
                }}
                className="group bg-slate-900/80 hover:bg-slate-850 border border-slate-800/80 hover:border-emerald-500/50 rounded-2xl p-4 transition-all duration-300 hover:-translate-y-1 hover:shadow-xl hover:shadow-emerald-500/10 cursor-pointer flex flex-col justify-between"
              >
                <div>
                  {/* VINYL / COVER ART */}
                  <div className="relative aspect-square w-full rounded-xl overflow-hidden bg-slate-950 mb-3 border border-slate-800/80 group-hover:border-slate-700">
                    <img
                      src={song.coverUrl}
                      alt={song.title}
                      className="w-full h-full object-cover transition duration-500 group-hover:scale-105"
                    />
                    <div className="absolute top-2 right-2 bg-slate-950/80 backdrop-blur-md px-2 py-0.5 rounded-md border border-slate-700/60 text-[10px] font-bold text-emerald-400">
                      {song.year}
                    </div>
                    <div className="absolute bottom-2 left-2 bg-slate-950/80 backdrop-blur-md px-2 py-0.5 rounded-md border border-slate-700/60 text-[10px] font-medium text-slate-300">
                      {song.genre}
                    </div>
                  </div>

                  {/* TITLE & ARTIST */}
                  <h3 className="font-bold text-white text-base truncate group-hover:text-emerald-400 transition">
                    {song.title}
                  </h3>
                  <p className="text-xs font-medium text-emerald-400/90 truncate mb-1">
                    {song.artist}
                  </p>

                  {/* BAND / SINGER & COMPOSER INFO */}
                  <div className="text-[11px] text-slate-400 space-y-0.5 mt-2 bg-slate-950/50 p-2 rounded-lg border border-slate-800/50">
                    <div className="truncate">
                      <span className="text-slate-500">Penyanyi: </span>
                      <span className="text-slate-300 font-medium">{song.singer}</span>
                    </div>
                    <div className="truncate">
                      <span className="text-slate-500">Pencipta: </span>
                      <span className="text-slate-300 font-medium">{song.composer}</span>
                    </div>
                    <div className="truncate">
                      <span className="text-slate-500">Band: </span>
                      <span className="text-slate-300 font-medium">{song.band}</span>
                    </div>
                  </div>

                  {/* WHY VIRAL NOW */}
                  <p className="text-[11px] text-slate-400 line-clamp-2 mt-2.5 leading-relaxed">
                    💡 <span className="italic">{song.whyViralNow}</span>
                  </p>
                </div>

                {/* CARD FOOTER */}
                <div className="mt-4 pt-3 border-t border-slate-800/60 flex items-center justify-between text-xs">
                  <span className="text-[11px] text-emerald-400 group-hover:underline flex items-center gap-1 font-semibold">
                    <span>Lihat Detail & Relasi</span>
                    <span>&rarr;</span>
                  </span>
                  <a
                    href={song.spotifyUrl}
                    target="_blank"
                    rel="noreferrer"
                    onClick={(e) => e.stopPropagation()}
                    className="p-1.5 rounded-full bg-emerald-500/10 hover:bg-emerald-500 text-emerald-400 hover:text-slate-950 transition"
                    title="Buka di Spotify"
                  >
                    <svg className="w-3.5 h-3.5" fill="currentColor" viewBox="0 0 24 24">
                      <path d="M12 0C5.373 0 0 5.373 0 12s5.373 12 12 12 12-5.373 12-12S18.627 0 12 0zm5.503 17.308c-.215.353-.674.464-1.027.249-2.812-1.718-6.352-2.107-10.521-1.155-.404.093-.804-.16-.897-.564-.092-.404.161-.804.564-.897 4.569-1.042 8.487-.6 11.632 1.34.353.215.464.674.249 1.027zm1.469-3.267c-.27.439-.844.58-1.283.31-3.218-1.978-8.124-2.55-11.93-1.394-.494.15-1.02-.132-1.17-.626-.15-.494.132-1.02.626-1.17 4.354-1.321 9.774-.683 13.447 1.576.439.27.58.844.31 1.283zm.126-3.411c-3.858-2.29-10.222-2.502-13.886-1.39-.59.179-1.218-.16-1.397-.75-.179-.59.16-1.218.75-1.397 4.218-1.281 11.233-1.034 15.688 1.611.531.314.707 1.002.393 1.533-.314.531-1.002.707-1.533.393z" />
                    </svg>
                  </a>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>

      {/* 4. DETAIL MODAL (PENCIPTA, PENYANYI, BAND, TAHUN, GENRE, & REKOMENDASI LENGKAP) */}
      {activeSongDetail && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm overflow-y-auto">
          <div className="bg-slate-900 border border-slate-700/80 rounded-2xl max-w-3xl w-full p-6 sm:p-7 max-h-[90vh] overflow-y-auto shadow-2xl relative">
            {/* CLOSE BUTTON */}
            <button
              onClick={() => setActiveSongDetail(null)}
              className="absolute top-4 right-4 w-8 h-8 rounded-full bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white flex items-center justify-center transition cursor-pointer"
            >
              ✕
            </button>

            {/* HEADER DETAIL */}
            <div className="flex flex-col sm:flex-row gap-5 items-start mb-6">
              <div className="w-28 h-28 sm:w-36 sm:h-36 rounded-2xl overflow-hidden bg-slate-950 shrink-0 border border-slate-700/80 shadow-md">
                <img
                  src={activeSongDetail.coverUrl}
                  alt={activeSongDetail.title}
                  className="w-full h-full object-cover"
                />
              </div>

              <div className="flex-1">
                <div className="flex items-center gap-2 mb-1">
                  <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 text-xs font-semibold">
                    {activeSongDetail.genre}
                  </span>
                  <span className="px-2.5 py-0.5 rounded-full bg-slate-800 text-slate-300 border border-slate-700 text-xs font-semibold">
                    Tahun {activeSongDetail.year}
                  </span>
                </div>

                <h2 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
                  {activeSongDetail.title}
                </h2>
                <p className="text-sm font-semibold text-emerald-400 mt-0.5 mb-2">
                  {activeSongDetail.artist} • Album: &quot;{activeSongDetail.album}&quot;
                </p>

                <p className="text-xs text-slate-300 leading-relaxed mb-3">
                  {activeSongDetail.description}
                </p>

                <a
                  href={activeSongDetail.spotifyUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-bold transition shadow-lg shadow-emerald-500/20"
                >
                  <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M12 0C5.373 0 0 5.373 0 12s5.373 12 12 12 12-5.373 12-12S18.627 0 12 0zm5.503 17.308c-.215.353-.674.464-1.027.249-2.812-1.718-6.352-2.107-10.521-1.155-.404.093-.804-.16-.897-.564-.092-.404.161-.804.564-.897 4.569-1.042 8.487-.6 11.632 1.34.353.215.464.674.249 1.027zm1.469-3.267c-.27.439-.844.58-1.283.31-3.218-1.978-8.124-2.55-11.93-1.394-.494.15-1.02-.132-1.17-.626-.15-.494.132-1.02.626-1.17 4.354-1.321 9.774-.683 13.447 1.576.439.27.58.844.31 1.283zm.126-3.411c-3.858-2.29-10.222-2.502-13.886-1.39-.59.179-1.218-.16-1.397-.75-.179-.59.16-1.218.75-1.397 4.218-1.281 11.233-1.034 15.688 1.611.531.314.707 1.002.393 1.533-.314.531-1.002.707-1.533.393z" />
                  </svg>
                  <span>Putar Lagu di Spotify</span>
                </a>
              </div>
            </div>

            {/* TABEL ATRIBUT UTAMA (PENCIPTA, PENYANYI, BAND, TAHUN, GENRE) */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 mb-6 bg-slate-950 p-4 rounded-xl border border-slate-800">
              <div>
                <span className="text-[11px] text-slate-500 uppercase tracking-wider block font-semibold">
                  Pencipta Lagu
                </span>
                <span className="text-xs font-bold text-slate-200">
                  {activeSongDetail.composer}
                </span>
              </div>
              <div>
                <span className="text-[11px] text-slate-500 uppercase tracking-wider block font-semibold">
                  Penyanyi / Vokalis
                </span>
                <span className="text-xs font-bold text-emerald-400">
                  {activeSongDetail.singer}
                </span>
              </div>
              <div>
                <span className="text-[11px] text-slate-500 uppercase tracking-wider block font-semibold">
                  Band / Grup Musik
                </span>
                <span className="text-xs font-bold text-slate-200">
                  {activeSongDetail.band}
                </span>
              </div>
              <div>
                <span className="text-[11px] text-slate-500 uppercase tracking-wider block font-semibold">
                  Tahun Lagu Dibuat
                </span>
                <span className="text-xs font-bold text-slate-200">
                  {activeSongDetail.year} (1990 - 2010)
                </span>
              </div>
              <div>
                <span className="text-[11px] text-slate-500 uppercase tracking-wider block font-semibold">
                  Genre Musik
                </span>
                <span className="text-xs font-bold text-slate-200">
                  {activeSongDetail.genre}
                </span>
              </div>
              <div>
                <span className="text-[11px] text-slate-500 uppercase tracking-wider block font-semibold">
                  Kota Asal
                </span>
                <span className="text-xs font-bold text-slate-200">
                  {activeSongDetail.origin}
                </span>
              </div>
            </div>

            {/* ALASAN MASIH VIRAL */}
            <div className="mb-6 bg-emerald-950/20 border border-emerald-500/20 p-3.5 rounded-xl">
              <span className="text-xs font-bold text-emerald-400 block mb-1">
                🔥 Kenapa Masih Viral & Hits Sampai Sekarang?
              </span>
              <p className="text-xs text-slate-300 leading-relaxed">
                {activeSongDetail.whyViralNow}
              </p>
            </div>

            {/* SECTION REKOMENDASI 1: PENYANYI / BAND YANG SAMA */}
            <div className="mb-6">
              <div className="flex items-center justify-between mb-2.5">
                <h4 className="text-xs font-bold text-slate-300 uppercase tracking-wider flex items-center gap-1.5">
                  <span>🎤</span>
                  <span>
                    Lagu Lain dari Penyanyi / Band yang Sama ({activeSongDetail.artist}):
                  </span>
                </h4>
              </div>

              {sameArtistRecommendations.length === 0 ? (
                <p className="text-xs text-slate-500 italic bg-slate-950 p-3 rounded-lg border border-slate-800">
                  Tidak ada lagu lain dari penyanyi ini dalam database 1990-2010.
                </p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {sameArtistRecommendations.map((rec) => (
                    <div
                      key={rec.id}
                      onClick={() => setActiveSongDetail(rec)}
                      className="p-3 bg-slate-950 hover:bg-slate-800/80 rounded-xl border border-slate-800 hover:border-emerald-500/40 transition cursor-pointer flex items-center justify-between group"
                    >
                      <div className="flex items-center space-x-3 truncate">
                        <img
                          src={rec.coverUrl}
                          alt={rec.title}
                          className="w-10 h-10 rounded-lg object-cover shrink-0"
                        />
                        <div className="truncate">
                          <p className="text-xs font-bold text-white group-hover:text-emerald-400 truncate">
                            {rec.title}
                          </p>
                          <p className="text-[11px] text-slate-400 truncate">
                            Tahun {rec.year} • {rec.genre}
                          </p>
                        </div>
                      </div>
                      <span className="text-xs text-emerald-400 font-bold ml-2">&rarr;</span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* SECTION REKOMENDASI 2: GENRE YANG SAMA */}
            <div className="mb-6">
              <div className="flex items-center justify-between mb-2.5">
                <h4 className="text-xs font-bold text-slate-300 uppercase tracking-wider flex items-center gap-1.5">
                  <span>🎸</span>
                  <span>
                    Rekomendasi Lagu Serupa dengan Genre yang Sama ({activeSongDetail.genre}):
                  </span>
                </h4>
              </div>

              {sameGenreRecommendations.length === 0 ? (
                <p className="text-xs text-slate-500 italic bg-slate-950 p-3 rounded-lg border border-slate-800">
                  Belum ada lagu lain dalam genre ini.
                </p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {sameGenreRecommendations.map((rec) => (
                    <div
                      key={rec.id}
                      onClick={() => setActiveSongDetail(rec)}
                      className="p-3 bg-slate-950 hover:bg-slate-800/80 rounded-xl border border-slate-800 hover:border-emerald-500/40 transition cursor-pointer flex items-center justify-between group"
                    >
                      <div className="flex items-center space-x-3 truncate">
                        <img
                          src={rec.coverUrl}
                          alt={rec.title}
                          className="w-10 h-10 rounded-lg object-cover shrink-0"
                        />
                        <div className="truncate">
                          <p className="text-xs font-bold text-white group-hover:text-emerald-400 truncate">
                            {rec.title}
                          </p>
                          <p className="text-[11px] text-slate-400 truncate">
                            {rec.artist} • {rec.year}
                          </p>
                        </div>
                      </div>
                      <span className="text-xs text-emerald-400 font-bold ml-2">&rarr;</span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* TOMBOL TOGGLE TRIPLE RDF */}
            <div className="border-t border-slate-800 pt-4">
              <button
                onClick={() => setActiveRdfView(!activeRdfView)}
                className="text-xs text-slate-400 hover:text-emerald-400 flex items-center gap-1.5 font-medium transition cursor-pointer"
              >
                <span>{activeRdfView ? '▲ Sembunyikan' : '▼ Tampilkan'} Triples RDF Semantik (Subject-Predicate-Object)</span>
              </button>

              {activeRdfView && (
                <div className="mt-3 bg-slate-950 p-3.5 rounded-xl border border-slate-800 text-[11px] font-mono text-slate-300 overflow-x-auto space-y-1">
                  <div>&lt;{activeSongDetail.uri}&gt; a ex:Song, schema:MusicRecording .</div>
                  <div>&lt;{activeSongDetail.uri}&gt; schema:name &quot;{activeSongDetail.title}&quot; .</div>
                  <div>&lt;{activeSongDetail.uri}&gt; schema:byArtist &quot;{activeSongDetail.artist}&quot; .</div>
                  <div>&lt;{activeSongDetail.uri}&gt; schema:composer &quot;{activeSongDetail.composer}&quot; .</div>
                  <div>&lt;{activeSongDetail.uri}&gt; ex:singer &quot;{activeSongDetail.singer}&quot; .</div>
                  <div>&lt;{activeSongDetail.uri}&gt; ex:band &quot;{activeSongDetail.band}&quot; .</div>
                  <div>&lt;{activeSongDetail.uri}&gt; schema:datePublished &quot;{activeSongDetail.year}&quot;^^xsd:gYear .</div>
                  <div>&lt;{activeSongDetail.uri}&gt; schema:genre &quot;{activeSongDetail.genre}&quot; .</div>
                  <div>&lt;{activeSongDetail.uri}&gt; schema:inAlbum &quot;{activeSongDetail.album}&quot; .</div>
                  <div>&lt;{activeSongDetail.uri}&gt; ex:origin &quot;{activeSongDetail.origin}&quot; .</div>
                  <div>&lt;{activeSongDetail.uri}&gt; ex:whyViralNow &quot;{activeSongDetail.whyViralNow}&quot; .</div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* 5. SPARQL QUERY INSPECTOR MODAL */}
      {showSparqlModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm">
          <div className="bg-slate-900 border border-slate-700/80 rounded-2xl max-w-2xl w-full p-6 shadow-2xl relative">
            <div className="flex items-center justify-between mb-4 pb-3 border-b border-slate-800">
              <div className="flex items-center space-x-2">
                <span className="w-3 h-3 rounded-full bg-emerald-400" />
                <h3 className="font-bold text-white text-base">Live SPARQL 1.1 Query</h3>
              </div>
              <button
                onClick={() => setShowSparqlModal(false)}
                className="text-slate-400 hover:text-white transition"
              >
                ✕
              </button>
            </div>

            <p className="text-xs text-slate-400 mb-3">
              Query ini otomatis di-generate dan dikirim ke Apache Jena Fuseki endpoint{' '}
              <code className="text-emerald-400">/nostalgia_music/sparql</code>:
            </p>

            <pre className="p-4 bg-slate-950 rounded-xl text-xs font-mono text-emerald-300 border border-slate-800 overflow-x-auto max-h-72">
              {currentSparqlQuery}
            </pre>

            <div className="mt-4 flex justify-end space-x-3">
              <button
                onClick={() => {
                  navigator.clipboard.writeText(currentSparqlQuery);
                  alert('Query SPARQL berhasil disalin!');
                }}
                className="px-4 py-2 bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-bold rounded-lg transition"
              >
                Salin Query
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 6. FOOTER */}
      <footer className="border-t border-slate-800/80 bg-slate-950 py-6 text-center text-xs text-slate-500">
        <p>&copy; 2026 IndoViral Music Search • Tugas Besar Web Semantik</p>
        <p className="text-[11px] text-slate-600 mt-1">
          Built with Next.js 16, Apache Jena Fuseki, RDF/Turtle (60 Lagu 1990-2010), & SPARQL 1.1
        </p>
      </footer>
    </div>
  );
}
