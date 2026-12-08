'use client';

import React, { useState, useEffect, useMemo, useRef } from 'react';
import { Song } from '@/lib/types';
import { FALLBACK_SONGS } from '@/lib/fallback-data';
import { calculateFuzzyScore } from '@/lib/fuzzy';
import { getArtistPhoto } from '@/lib/artist-photos';

const GENRES = [
  { id: 'all', label: 'Semua Genre' },
  { id: 'Pop', label: 'Pop' },
  { id: 'Romantis', label: 'Romantis' },
  { id: 'Rock', label: 'Rock' },
  { id: 'Slow', label: 'Slow' },
  { id: 'Melayu', label: 'Melayu' },
];

const QUICK_SEARCHES = ['Dewa 19', 'Sheila on 7', 'Peterpan', 'Padi', 'shela'];
const ITEMS_PER_PAGE = 12;

function getPageNumbers(current: number, total: number): (number | 'ellipsis')[] {
  if (total <= 7) {
    return Array.from({ length: total }, (_, i) => i + 1);
  }
  const pages: (number | 'ellipsis')[] = [1];
  if (current > 3) pages.push('ellipsis');

  const start = Math.max(2, current - 1);
  const end = Math.min(total - 1, current + 1);
  for (let i = start; i <= end; i++) {
    pages.push(i);
  }

  if (current < total - 2) pages.push('ellipsis');
  pages.push(total);
  return pages;
}

export default function HomePage() {
  const [query, setQuery] = useState('');
  const [selectedGenre, setSelectedGenre] = useState('all');
  const [songs, setSongs] = useState<Song[]>(FALLBACK_SONGS);
  const [currentPage, setCurrentPage] = useState(1);
  const [activeSongDetail, setActiveSongDetail] = useState<Song | null>(null);
  const [detailTab, setDetailTab] = useState<'overview' | 'rdf'>('overview');
  const [loading, setLoading] = useState(false);
  const catalogRef = useRef<HTMLDivElement | null>(null);

<<<<<<< HEAD
  // 5 genre yang diminta
  const genres = [
    { id: 'all', label: 'Semua' },
    { id: 'Pop', label: 'Pop' },
    { id: 'Romantis', label: 'Romantis' },
    { id: 'Rock', label: 'Rock' },
    { id: 'Slow', label: 'Slow' },
    { id: 'Melayu', label: 'Melayu' },
  ];
=======
  // Semantic Web metadata from /api/sparql
  const [dataSource, setDataSource] = useState<'fuseki' | 'local_rdf'>('local_rdf');
  const [endpoint, setEndpoint] = useState('http://localhost:3030/nostalgia_music/sparql');
  const [sparqlQuery, setSparqlQuery] = useState('');
  const [showSparqlModal, setShowSparqlModal] = useState(false);
  const [copiedSparql, setCopiedSparql] = useState(false);

  // Close modals on Escape key
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setActiveSongDetail(null);
        setShowSparqlModal(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const openSongDetail = (song: Song) => {
    setActiveSongDetail(song);
    setDetailTab('overview');
  };
>>>>>>> origin/ui/ux

  // -------------------------------------------------
  // Ambil data (Fuseki → fallback)
  // -------------------------------------------------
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
          setCurrentPage(1);
          if (json.source) setDataSource(json.source);
          if (json.endpoint) setEndpoint(json.endpoint);
          if (json.sparqlQuery) setSparqlQuery(json.sparqlQuery);
        }
      } catch {
<<<<<<< HEAD
        // FALLBACK LOKAL
=======
        // Fallback lokal
        setDataSource('local_rdf');
>>>>>>> origin/ui/ux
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
        setCurrentPage(1);
      } finally {
        setLoading(false);
      }
    };

    const timer = setTimeout(fetchResults, 200);
    return () => clearTimeout(timer);
  }, [query, selectedGenre]);

<<<<<<< HEAD
  // -------------------------------------------------
  // Rekomendasi lagu dengan genre yang sama (max 4)
  // -------------------------------------------------
=======
  const totalPages = Math.max(1, Math.ceil(songs.length / ITEMS_PER_PAGE));
  const safePage = Math.min(currentPage, totalPages);

  const paginatedSongs = useMemo(() => {
    const start = (safePage - 1) * ITEMS_PER_PAGE;
    return songs.slice(start, start + ITEMS_PER_PAGE);
  }, [songs, safePage]);

  const pageNumbers = useMemo(
    () => getPageNumbers(safePage, totalPages),
    [safePage, totalPages]
  );

  const handlePageChange = (page: number) => {
    const next = Math.max(1, Math.min(page, totalPages));
    setCurrentPage(next);
    catalogRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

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
>>>>>>> origin/ui/ux
  const sameGenreRecommendations = useMemo(() => {
    if (!activeSongDetail) return [];
    return FALLBACK_SONGS.filter(
      (s) =>
        s.id !== activeSongDetail.id &&
        s.genre.toLowerCase() === activeSongDetail.genre.toLowerCase() &&
        s.artist.toLowerCase() !== activeSongDetail.artist.toLowerCase()
    ).slice(0, 4);
  }, [activeSongDetail]);

<<<<<<< HEAD
  // -------------------------------------------------
  // Render UI
  // -------------------------------------------------
  return (
    <div className="min-h-screen bg-slate-900 text-slate-100 flex flex-col justify-between font-sans">
      {/* HEADER */}
      <header className="border-b border-slate-800 bg-slate-900 sticky top-0 z-30">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between">
          <span className="text-base font-semibold text-white tracking-tight">
            Indo Viral Old (1990 - 2010)
          </span>
          <span className="text-xs text-slate-400">{songs.length} Lagu</span>
        </div>
      </header>

      {/* MAIN AREA */}
      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-8 w-full flex-1">
        {/* Judul */}
        <div className="max-w-2xl mx-auto text-center mb-6">
          <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
            Indo Viral Old (1990 - 2010)
          </h1>
          <p className="mt-1 text-xs text-slate-400">
            Pencarian lagu‑lagu hits Indonesia era 1990 sampai 2010
          </p>
        </div>

        {/* Input pencarian */}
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
=======
  // Triples RDF untuk modal inspector
  const songTriples = useMemo(() => {
    if (!activeSongDetail) return [];
    const subj = activeSongDetail.uri || `ex:${activeSongDetail.id}`;
    return [
      { s: subj, p: 'rdf:type', o: 'ex:Song, schema:MusicRecording' },
      { s: subj, p: 'schema:name', o: `"${activeSongDetail.title}"` },
      { s: subj, p: 'schema:byArtist', o: `"${activeSongDetail.artist}"` },
      { s: subj, p: 'schema:composer', o: `"${activeSongDetail.composer}"` },
      { s: subj, p: 'ex:singer', o: `"${activeSongDetail.singer}"` },
      { s: subj, p: 'ex:band', o: `"${activeSongDetail.band}"` },
      { s: subj, p: 'schema:inAlbum', o: `"${activeSongDetail.album}"` },
      { s: subj, p: 'schema:datePublished', o: `"${activeSongDetail.year}"^^xsd:integer` },
      { s: subj, p: 'schema:genre', o: `"${activeSongDetail.genre}"` },
      { s: subj, p: 'ex:origin', o: `"${activeSongDetail.origin}"` },
      { s: subj, p: 'ex:whyViralNow', o: `"${activeSongDetail.whyViralNow}"` },
      { s: subj, p: 'ex:spotifyUrl', o: `<${activeSongDetail.spotifyUrl}>` },
    ];
  }, [activeSongDetail]);

  const handleCopySparql = async () => {
    if (!sparqlQuery) return;
    try {
      await navigator.clipboard.writeText(sparqlQuery);
      setCopiedSparql(true);
      setTimeout(() => setCopiedSparql(false), 2000);
    } catch {
      // ignore clipboard errors
    }
  };

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100 flex flex-col justify-between font-sans relative overflow-x-hidden">
      {/* Subtle Ambient Background Spotlight */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-x-0 top-0 h-[480px] bg-[radial-gradient(ellipse_70%_50%_at_50%_-10%,rgba(245,158,11,0.12),transparent_70%)]"
      />

      {/* 1. STICKY GLASSMORPHIC HEADER */}
      <header className="sticky top-0 z-30 border-b border-white/[0.08] bg-zinc-950/80 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          {/* Brand */}
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-amber-400 to-amber-600 flex items-center justify-center shadow-lg shadow-amber-500/20 shrink-0">
              <svg
                className="w-5 h-5 text-zinc-950"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
              >
                <circle cx="12" cy="12" r="9" />
                <circle cx="12" cy="12" r="2.5" fill="currentColor" />
                <path d="M12 6a6 6 0 0 1 6 6" strokeLinecap="round" />
              </svg>
            </div>
            <div className="truncate">
              <div className="flex items-center gap-2">
                <span className="text-sm sm:text-base font-bold text-white tracking-tight truncate">
                  Indo Viral Old
                </span>
                <span className="hidden sm:inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold bg-amber-400/10 text-amber-300 border border-amber-400/20">
                  1990–2010
                </span>
              </div>
              <p className="text-[11px] text-zinc-400 hidden sm:block truncate">
                Semantic Web Music Archive
              </p>
            </div>
          </div>

          {/* Right Controls: Live Status + SPARQL Inspector */}
          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <div
              title={
                dataSource === 'fuseki'
                  ? `Terhubung ke ${endpoint}`
                  : 'Server Fuseki offline — menggunakan Local RDF Fallback'
              }
              className={`hidden md:inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-medium border ${
                dataSource === 'fuseki'
                  ? 'bg-emerald-500/10 text-emerald-300 border-emerald-500/25'
                  : 'bg-zinc-900 text-zinc-300 border-white/10'
              }`}
            >
              <span
                className={`w-2 h-2 rounded-full ${
                  dataSource === 'fuseki' ? 'bg-emerald-400 animate-pulse' : 'bg-amber-400'
                }`}
              />
              <span>{dataSource === 'fuseki' ? 'Fuseki Live' : 'Local RDF'}</span>
            </div>

            <button
              onClick={() => setShowSparqlModal(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-zinc-900 hover:bg-zinc-800 text-zinc-200 border border-white/10 hover:border-white/20 transition cursor-pointer"
            >
              <svg className="w-3.5 h-3.5 text-amber-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth="2"
                  d="M10 20l4-16m4 4l4 4-4 4M6 16l-4-4 4-4"
                />
              </svg>
              <span>SPARQL</span>
            </button>

            <span className="inline-flex items-center px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-white/[0.04] text-zinc-300 border border-white/[0.08] tabular-nums">
              {songs.length} <span className="hidden sm:inline ml-1 font-normal text-zinc-400">Lagu</span>
            </span>
          </div>
        </div>
      </header>

      {/* 2. MAIN CONTENT */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 pb-16 w-full flex-1 relative z-10">
        {/* HERO SECTION */}
        <section className="max-w-3xl mx-auto text-center mb-8">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/[0.04] border border-white/[0.08] text-[11px] font-medium text-zinc-300 mb-4">
            <span className="w-1.5 h-1.5 rounded-full bg-amber-400" />
            <span>RDF / Turtle • SPARQL 1.1 • Fuzzy Levenshtein Search</span>
          </div>

          <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-white leading-[1.15]">
            Indo Viral Old{' '}
            <span className="bg-gradient-to-r from-amber-300 via-amber-400 to-orange-400 bg-clip-text text-transparent">
              (1990–2010)
            </span>
          </h1>
          <p className="mt-3 text-sm sm:text-base text-zinc-400 max-w-xl mx-auto leading-relaxed">
            Eksplorasi katalog lagu legendaris Indonesia yang tak lekang oleh waktu dengan pencarian semantik toleran typo.
          </p>
        </section>

        {/* COMMAND-STYLE SEARCH BAR */}
        <section className="max-w-2xl mx-auto mb-6">
          <div className="relative group">
            <div className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-400 group-focus-within:text-amber-400 transition-colors">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
>>>>>>> origin/ui/ux
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth="2"
                  d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
                />
              </svg>
            </div>
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Cari judul lagu, penyanyi, band, pencipta, atau album..."
              className="w-full pl-12 pr-12 py-3.5 bg-zinc-900/90 border border-white/10 rounded-2xl text-white placeholder-zinc-500 text-sm sm:text-base shadow-2xl shadow-black/40 focus:outline-none focus:border-amber-400/50 focus:ring-4 focus:ring-amber-400/10 transition-all"
            />
            {query && (
              <button
                onClick={() => setQuery('')}
                aria-label="Hapus pencarian"
                className="absolute right-3.5 top-1/2 -translate-y-1/2 w-7 h-7 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-400 hover:text-white flex items-center justify-center text-xs transition cursor-pointer"
              >
                ✕
              </button>
            )}
          </div>

<<<<<<< HEAD
        {/* Filter genre */}
        <div className="max-w-2xl mx-auto mb-8 flex items-center justify-center flex-wrap gap-2">
          {genres.map((g) => {
=======
          {/* Quick Search Chips */}
          <div className="mt-3 flex items-center justify-center flex-wrap gap-1.5 text-xs">
            <span className="text-zinc-500 mr-1">Coba cari:</span>
            {QUICK_SEARCHES.map((term) => (
              <button
                key={term}
                onClick={() => setQuery(term)}
                className="px-2.5 py-1 rounded-full bg-white/[0.03] hover:bg-white/[0.08] text-zinc-400 hover:text-zinc-200 border border-white/[0.06] transition cursor-pointer"
              >
                {term}
              </button>
            ))}
          </div>
        </section>

        {/* GENRE FILTER PILLS */}
        <section className="max-w-3xl mx-auto mb-10 flex items-center justify-center flex-wrap gap-2">
          {GENRES.map((g) => {
>>>>>>> origin/ui/ux
            const active = selectedGenre === g.id;
            return (
              <button
                key={g.id}
                onClick={() => setSelectedGenre(g.id)}
                className={`px-4 py-2 rounded-full text-xs font-medium transition-all cursor-pointer border ${
                  active
                    ? 'bg-amber-400 text-zinc-950 font-semibold border-amber-300 shadow-lg shadow-amber-500/20'
                    : 'bg-zinc-900/80 text-zinc-300 border-white/[0.08] hover:bg-zinc-800 hover:text-white hover:border-white/15'
                }`}
              >
                {g.label}
              </button>
            );
          })}
        </section>

<<<<<<< HEAD
        {/* Daftar kartu lagu */}
        {loading ? (
          <div className="text-center py-16 text-slate-400 text-sm">Memuat lagu…</div>
        ) : songs.length === 0 ? (
          <div className="border border-slate-800 rounded-xl p-8 text-center bg-slate-850/50 max-w-md mx-auto">
            <p className="text-sm font-semibold text-white mb-1">Lagu Tidak Ditemukan</p>
=======
        {/* RESULTS TOOLBAR */}
        <div
          ref={catalogRef}
          className="scroll-mt-20 flex items-center justify-between mb-5 pb-3 border-b border-white/[0.06]"
        >
          <div className="flex items-center gap-1.5 text-xs sm:text-sm text-zinc-400">
            <span>Menampilkan</span>
            <span className="font-semibold text-white tabular-nums">
              {songs.length === 0
                ? '0'
                : `${(safePage - 1) * ITEMS_PER_PAGE + 1}–${Math.min(
                    safePage * ITEMS_PER_PAGE,
                    songs.length
                  )}`}
            </span>
            <span>dari</span>
            <span className="font-semibold text-white tabular-nums">{songs.length}</span>
            <span>
              lagu
              {selectedGenre !== 'all' ? ` dalam genre ${selectedGenre}` : ''}
              {query.trim() ? ` untuk "${query.trim()}"` : ''}
            </span>
          </div>
          {(query || selectedGenre !== 'all') && (
>>>>>>> origin/ui/ux
            <button
              onClick={() => {
                setQuery('');
                setSelectedGenre('all');
              }}
              className="text-xs font-medium text-amber-400 hover:text-amber-300 transition cursor-pointer"
            >
              Reset filter
            </button>
          )}
        </div>

        {/* 3. SONG CATALOG GRID */}
        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
            {Array.from({ length: 8 }).map((_, idx) => (
              <div
                key={idx}
                className="bg-zinc-900/60 border border-white/[0.06] rounded-2xl p-3.5 animate-pulse"
              >
                <div className="w-full aspect-[4/3] rounded-xl bg-zinc-800/80 mb-3.5" />
                <div className="h-4 bg-zinc-800 rounded w-3/4 mb-2" />
                <div className="h-3 bg-zinc-800/70 rounded w-1/2 mb-4" />
                <div className="h-3 bg-zinc-800/50 rounded w-full" />
              </div>
            ))}
          </div>
        ) : songs.length === 0 ? (
          <div className="border border-white/[0.08] rounded-2xl p-10 text-center bg-zinc-900/50 max-w-md mx-auto my-8">
            <div className="w-12 h-12 rounded-2xl bg-zinc-800/80 border border-white/10 flex items-center justify-center mx-auto mb-4 text-zinc-400">
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth="1.8"
                  d="M9.172 16.172a4 4 0 015.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                />
              </svg>
            </div>
            <p className="text-base font-semibold text-white mb-1">Lagu Tidak Ditemukan</p>
            <p className="text-xs text-zinc-400 mb-5">
              Coba gunakan kata kunci lain atau ubah filter genre yang dipilih.
            </p>
            <button
              onClick={() => {
                setQuery('');
                setSelectedGenre('all');
              }}
              className="px-4 py-2 bg-amber-400 hover:bg-amber-300 text-zinc-950 font-semibold text-xs rounded-lg transition cursor-pointer"
            >
              Tampilkan Semua Lagu
            </button>
          </div>
        ) : (
<<<<<<< HEAD
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {songs.map((song) => {
              const artistImg = getArtistPhoto(song.artist);
=======
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
              {paginatedSongs.map((song) => {
              const artistImg = song.coverUrl || getArtistPhoto(song.artist);

>>>>>>> origin/ui/ux
              return (
                <article
                  key={song.id}
                  onClick={() => openSongDetail(song)}
                  className="group bg-zinc-900/70 hover:bg-zinc-900 border border-white/[0.07] hover:border-amber-400/35 rounded-2xl p-3.5 transition-all duration-300 hover:-translate-y-1 hover:shadow-2xl hover:shadow-amber-500/[0.06] cursor-pointer flex flex-col justify-between"
                >
                  <div>
<<<<<<< HEAD
                    {/* Foto artis (sama untuk artis yang sama) */}
                    <div className="w-full h-44 rounded-lg overflow-hidden bg-slate-900 mb-3 relative">
                      <img src={artistImg} alt={song.artist} className="w-full h-full object-cover" loading="lazy" />
                      <div className="absolute top-2 right-2 bg-slate-900/80 px-2 py-0.5 rounded text-[10px] text-slate-200 font-medium border border-slate-700/60">
=======
                    {/* ARTWORK */}
                    <div className="w-full aspect-[4/3] rounded-xl overflow-hidden bg-zinc-950 mb-3.5 relative">
                      <img
                        src={artistImg}
                        alt={song.artist}
                        className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                        loading="lazy"
                      />
                      {/* Bottom gradient scrim for readable badges */}
                      <div className="absolute inset-0 bg-gradient-to-t from-zinc-950/85 via-zinc-950/15 to-transparent" />

                      <div className="absolute top-2.5 right-2.5 bg-zinc-950/75 backdrop-blur-md px-2.5 py-0.5 rounded-full text-[11px] text-zinc-100 font-semibold border border-white/10 tabular-nums">
>>>>>>> origin/ui/ux
                        {song.year}
                      </div>
                      <div className="absolute bottom-2.5 left-2.5 bg-zinc-950/75 backdrop-blur-md px-2.5 py-0.5 rounded-full text-[11px] text-amber-300 font-medium border border-amber-400/20">
                        {song.genre}
                      </div>
                    </div>

<<<<<<< HEAD
                    {/* Judul & artis */}
                    <h3 className="font-semibold text-white text-base leading-snug truncate">{song.title}</h3>
                    <p className="text-xs text-slate-300 truncate mt-0.5">{song.artist}</p>

                    {/* Metadata singkat */}
                    <div className="mt-2.5 pt-2 border-t border-slate-700/60 text-[11px] text-slate-400 space-y-0.5">
                      <div className="truncate">
                        <span className="text-slate-400">Pencipta: </span>
                        <span className="text-slate-200">{song.composer}</span>
=======
                    {/* TITLE & ARTIST */}
                    <h3 className="font-bold text-white text-base leading-snug truncate group-hover:text-amber-300 transition-colors">
                      {song.title}
                    </h3>
                    <p className="text-xs font-medium text-zinc-400 truncate mt-0.5">
                      {song.artist}
                    </p>

                    {/* METADATA */}
                    <div className="mt-3 pt-2.5 border-t border-white/[0.06] text-[11px] text-zinc-400 space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-zinc-500 shrink-0">Pencipta</span>
                        <span className="text-zinc-200 font-medium truncate">{song.composer}</span>
                      </div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-zinc-500 shrink-0">Album</span>
                        <span className="text-zinc-300 truncate">{song.album}</span>
>>>>>>> origin/ui/ux
                      </div>
                    </div>
                  </div>

<<<<<<< HEAD
                  {/* Tautan ke detail */}
                  <div className="mt-3 pt-2 text-[11px] text-slate-400 hover:text-white flex items-center justify-between">
                    <span>Detail lagu</span>
                    <span>&rarr;</span>
=======
                  {/* CARD FOOTER */}
                  <div className="mt-3.5 pt-2.5 border-t border-white/[0.05] text-xs font-medium text-zinc-400 group-hover:text-amber-300 flex items-center justify-between transition-colors">
                    <span>Lihat detail &amp; RDF</span>
                    <span className="transform transition-transform duration-200 group-hover:translate-x-1">
                      &rarr;
                    </span>
>>>>>>> origin/ui/ux
                  </div>
                  </article>
                );
              })}
            </div>

            {/* PAGINATION CONTROLS */}
            {totalPages > 1 && (
              <nav
                aria-label="Navigasi halaman katalog lagu"
                className="mt-10 flex flex-col sm:flex-row items-center justify-between gap-4 pt-6 border-t border-white/[0.06]"
              >
                <p className="text-xs text-zinc-500 tabular-nums">
                  Halaman <span className="text-zinc-200 font-semibold">{safePage}</span> dari{' '}
                  <span className="text-zinc-200 font-semibold">{totalPages}</span>
                </p>

                <div className="flex items-center flex-wrap justify-center gap-1.5">
                  <button
                    onClick={() => handlePageChange(safePage - 1)}
                    disabled={safePage === 1}
                    className="px-3 py-1.5 rounded-lg text-xs font-medium bg-zinc-900 text-zinc-300 border border-white/[0.08] hover:bg-zinc-800 hover:text-white disabled:opacity-40 disabled:pointer-events-none transition cursor-pointer"
                  >
                    &larr; Sebelumnya
                  </button>

                  {pageNumbers.map((item, idx) =>
                    item === 'ellipsis' ? (
                      <span
                        key={`ellipsis-${idx}`}
                        className="px-2 py-1.5 text-xs text-zinc-500 select-none"
                      >
                        &hellip;
                      </span>
                    ) : (
                      <button
                        key={item}
                        onClick={() => handlePageChange(item)}
                        aria-current={item === safePage ? 'page' : undefined}
                        className={`min-w-[34px] h-[32px] px-2.5 rounded-lg text-xs font-semibold transition cursor-pointer tabular-nums border ${
                          item === safePage
                            ? 'bg-amber-400 text-zinc-950 border-amber-300 shadow-lg shadow-amber-500/20'
                            : 'bg-zinc-900/80 text-zinc-300 border-white/[0.08] hover:bg-zinc-800 hover:text-white'
                        }`}
                      >
                        {item}
                      </button>
                    )
                  )}

                  <button
                    onClick={() => handlePageChange(safePage + 1)}
                    disabled={safePage === totalPages}
                    className="px-3 py-1.5 rounded-lg text-xs font-medium bg-zinc-900 text-zinc-300 border border-white/[0.08] hover:bg-zinc-800 hover:text-white disabled:opacity-40 disabled:pointer-events-none transition cursor-pointer"
                  >
                    Berikutnya &rarr;
                  </button>
                </div>
              </nav>
            )}
          </>
        )}
      </main>

      {/* MODAL DETAIL LAGU */}
      {activeSongDetail && (
<<<<<<< HEAD
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-xs">
          <div className="bg-slate-800 border border-slate-700 rounded-xl max-w-2xl w-full p-5 sm:p-6 max-h-[90vh] overflow-y-auto shadow-xl relative">
            {/* Tombol tutup */}
            <button
              onClick={() => setActiveSongDetail(null)}
              className="absolute top-4 right-4 w-7 h-7 rounded-md bg-slate-700 hover:bg-slate-600 text-slate-300 hover:text-white flex items-center justify-center text-xs transition cursor-pointer"
            >
              ✕
            </button>

            {/* Header detail */}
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
                  <span className="text-slate-400">Tahun {activeSongDetail.year}</span>
                </div>

                <h2 className="text-xl sm:text-2xl font-bold text-white">{activeSongDetail.title}</h2>

                <p className="text-xs text-slate-300 mt-0.5">
                  Penyanyi/Band:{' '}
                  <span className="font-semibold text-white">{activeSongDetail.artist}</span>{' '}
                  • Album: “{activeSongDetail.album}”
                </p>

                <p className="text-xs text-slate-300 mt-2 leading-relaxed">{activeSongDetail.description}</p>
              </div>
            </div>

            {/* Tabel atribut lengkap */}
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

            {/* Alasan masih hits */}
            <div className="mb-4 bg-slate-900/50 border border-slate-700/60 p-3 rounded-lg text-xs">
              <span className="font-semibold text-slate-200 block mb-0.5">Kenapa Masih Hits Sekarang:</span>
              <p className="text-slate-300 leading-relaxed">{activeSongDetail.whyViralNow}</p>
            </div>

            {/* Rekomendasi lagu dengan genre yang sama */}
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
                      <span className="text-xs text-slate-400 ml-2">→</span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Footer modal */}
            <div className="border-t border-slate-700 pt-3 flex items-center justify-end text-xs">
=======
        <div
          onClick={() => setActiveSongDetail(null)}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-zinc-900 border border-white/10 rounded-2xl max-w-2xl w-full max-h-[90vh] flex flex-col overflow-hidden shadow-2xl shadow-black/70 relative"
          >
            {/* MODAL HEADER */}
            <div className="relative p-5 sm:p-6 border-b border-white/[0.08] bg-gradient-to-b from-amber-500/[0.07] to-transparent">
              <button
                onClick={() => setActiveSongDetail(null)}
                aria-label="Tutup modal"
                className="absolute top-4 right-4 w-8 h-8 rounded-lg bg-zinc-800/90 hover:bg-zinc-700 text-zinc-400 hover:text-white border border-white/10 flex items-center justify-center text-xs transition cursor-pointer"
              >
                ✕
              </button>

              <div className="flex flex-col sm:flex-row gap-4 sm:gap-5 items-start pr-8">
                <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-xl overflow-hidden bg-zinc-950 shrink-0 border border-white/10 shadow-lg">
                  <img
                    src={activeSongDetail.coverUrl || getArtistPhoto(activeSongDetail.artist)}
                    alt={activeSongDetail.artist}
                    className="w-full h-full object-cover"
                  />
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-center flex-wrap gap-2 mb-1.5 text-xs">
                    <span className="px-2.5 py-0.5 rounded-full bg-amber-400/15 text-amber-300 font-semibold border border-amber-400/25">
                      {activeSongDetail.genre}
                    </span>
                    <span className="px-2.5 py-0.5 rounded-full bg-white/[0.06] text-zinc-300 font-medium tabular-nums">
                      {activeSongDetail.year}
                    </span>
                    <span className="text-zinc-500">• {activeSongDetail.origin}</span>
                  </div>

                  <h2 className="text-xl sm:text-2xl font-extrabold text-white tracking-tight">
                    {activeSongDetail.title}
                  </h2>
                  <p className="text-xs sm:text-sm text-zinc-300 mt-0.5">
                    <span className="font-semibold text-white">{activeSongDetail.artist}</span>
                    <span className="text-zinc-500 mx-1.5">•</span>
                    <span className="text-zinc-400">Album &ldquo;{activeSongDetail.album}&rdquo;</span>
                  </p>

                  <p className="text-xs text-zinc-400 mt-2.5 leading-relaxed">
                    {activeSongDetail.description}
                  </p>
                </div>
              </div>

              {/* MODAL TAB SWITCHER */}
              <div className="mt-5 flex items-center gap-2">
                <button
                  onClick={() => setDetailTab('overview')}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
                    detailTab === 'overview'
                      ? 'bg-white text-zinc-950'
                      : 'bg-zinc-800/80 text-zinc-300 hover:bg-zinc-800 hover:text-white'
                  }`}
                >
                  Detail &amp; Rekomendasi
                </button>
                <button
                  onClick={() => setDetailTab('rdf')}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer inline-flex items-center gap-1.5 ${
                    detailTab === 'rdf'
                      ? 'bg-white text-zinc-950'
                      : 'bg-zinc-800/80 text-zinc-300 hover:bg-zinc-800 hover:text-white'
                  }`}
                >
                  <span>RDF Triples</span>
                  <span className="font-mono text-[10px] opacity-75">({songTriples.length})</span>
                </button>
              </div>
            </div>

            {/* MODAL BODY (SCROLLABLE) */}
            <div className="p-5 sm:p-6 overflow-y-auto flex-1 space-y-5">
              {detailTab === 'overview' ? (
                <>
                  {/* METADATA GRID */}
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                    {[
                      { label: 'Pencipta Lagu', value: activeSongDetail.composer },
                      { label: 'Penyanyi / Vokalis', value: activeSongDetail.singer },
                      { label: 'Band / Grup Musik', value: activeSongDetail.band },
                      { label: 'Tahun Rilis', value: String(activeSongDetail.year) },
                      { label: 'Genre Musik', value: activeSongDetail.genre },
                      { label: 'Kota Asal', value: activeSongDetail.origin },
                    ].map((item) => (
                      <div
                        key={item.label}
                        className="bg-zinc-950/70 p-3 rounded-xl border border-white/[0.06]"
                      >
                        <span className="text-[11px] text-zinc-500 block mb-0.5">{item.label}</span>
                        <span className="text-xs font-semibold text-zinc-100 block truncate">
                          {item.value}
                        </span>
                      </div>
                    ))}
                  </div>

                  {/* ALASAN MASIH HITS */}
                  <div className="bg-amber-400/[0.06] border border-amber-400/20 p-4 rounded-xl">
                    <span className="text-xs font-bold text-amber-300 flex items-center gap-1.5 mb-1">
                      <svg className="w-3.5 h-3.5" fill="currentColor" viewBox="0 0 20 20">
                        <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                      </svg>
                      Kenapa Masih Hits Sekarang
                    </span>
                    <p className="text-xs sm:text-sm text-zinc-200 leading-relaxed">
                      {activeSongDetail.whyViralNow}
                    </p>
                  </div>

                  {/* REKOMENDASI 1: ARTIS YANG SAMA */}
                  <div>
                    <h4 className="text-xs font-bold uppercase tracking-wider text-zinc-400 mb-2.5">
                      Lagu Lain dari {activeSongDetail.artist}
                    </h4>
                    {sameArtistRecommendations.length === 0 ? (
                      <p className="text-xs text-zinc-500 italic">
                        Tidak ada lagu lain dari artis ini di katalog.
                      </p>
                    ) : (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        {sameArtistRecommendations.map((rec) => (
                          <div
                            key={rec.id}
                            onClick={() => openSongDetail(rec)}
                            className="group p-2.5 bg-zinc-950/70 hover:bg-zinc-800/80 rounded-xl border border-white/[0.06] hover:border-amber-400/30 transition cursor-pointer flex items-center gap-3"
                          >
                            <img
                              src={rec.coverUrl || getArtistPhoto(rec.artist)}
                              alt={rec.artist}
                              className="w-10 h-10 rounded-lg object-cover shrink-0"
                            />
                            <div className="min-w-0 flex-1">
                              <p className="text-xs font-semibold text-white group-hover:text-amber-300 truncate transition-colors">
                                {rec.title}
                              </p>
                              <p className="text-[11px] text-zinc-400 truncate">
                                {rec.year} • {rec.genre}
                              </p>
                            </div>
                            <span className="text-xs text-zinc-500 group-hover:text-amber-300 transition-colors">
                              &rarr;
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* REKOMENDASI 2: GENRE YANG SAMA */}
                  <div>
                    <h4 className="text-xs font-bold uppercase tracking-wider text-zinc-400 mb-2.5">
                      Rekomendasi Genre {activeSongDetail.genre}
                    </h4>
                    {sameGenreRecommendations.length === 0 ? (
                      <p className="text-xs text-zinc-500 italic">
                        Belum ada lagu lain dalam genre ini.
                      </p>
                    ) : (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        {sameGenreRecommendations.map((rec) => (
                          <div
                            key={rec.id}
                            onClick={() => openSongDetail(rec)}
                            className="group p-2.5 bg-zinc-950/70 hover:bg-zinc-800/80 rounded-xl border border-white/[0.06] hover:border-amber-400/30 transition cursor-pointer flex items-center gap-3"
                          >
                            <img
                              src={rec.coverUrl || getArtistPhoto(rec.artist)}
                              alt={rec.artist}
                              className="w-10 h-10 rounded-lg object-cover shrink-0"
                            />
                            <div className="min-w-0 flex-1">
                              <p className="text-xs font-semibold text-white group-hover:text-amber-300 truncate transition-colors">
                                {rec.title}
                              </p>
                              <p className="text-[11px] text-zinc-400 truncate">
                                {rec.artist} • {rec.year}
                              </p>
                            </div>
                            <span className="text-xs text-zinc-500 group-hover:text-amber-300 transition-colors">
                              &rarr;
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </>
              ) : (
                /* RDF TRIPLES INSPECTOR TAB */
                <div>
                  <p className="text-xs text-zinc-400 mb-3">
                    Representasi graf semantik (Subject – Predicate – Object) untuk entitas lagu ini dalam ontologi{' '}
                    <code className="font-mono text-amber-300">schema.org</code> &amp;{' '}
                    <code className="font-mono text-amber-300">ex:Song</code>.
                  </p>
                  <div className="rounded-xl border border-white/[0.08] overflow-hidden bg-zinc-950">
                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse text-[11px] font-mono">
                        <thead>
                          <tr className="border-b border-white/[0.08] bg-zinc-900/90 text-zinc-400">
                            <th className="py-2.5 px-3 font-semibold">Predicate</th>
                            <th className="py-2.5 px-3 font-semibold">Object</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-white/[0.05]">
                          {songTriples.map((t, idx) => (
                            <tr key={idx} className="hover:bg-white/[0.02]">
                              <td className="py-2 px-3 text-amber-300 whitespace-nowrap align-top">
                                {t.p}
                              </td>
                              <td className="py-2 px-3 text-zinc-200 break-words">{t.o}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* MODAL FOOTER */}
            <div className="px-5 sm:px-6 py-4 border-t border-white/[0.08] bg-zinc-950/60 flex items-center justify-between gap-3">
              <span className="text-[11px] font-mono text-zinc-500 truncate">
                {activeSongDetail.uri || `ex:${activeSongDetail.id}`}
              </span>
>>>>>>> origin/ui/ux
              <a
                href={activeSongDetail.spotifyUrl}
                target="_blank"
                rel="noreferrer"
                className="px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-bold text-xs transition inline-flex items-center gap-2 shrink-0 shadow-lg shadow-emerald-500/20"
              >
                <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M12 2C6.477 2 2 6.477 2 12s4.477 10 10 10 10-4.477 10-10S17.523 2 12 2zm4.586 14.424a.622.622 0 01-.857.207c-2.348-1.435-5.304-1.76-8.785-.964a.623.623 0 01-.277-1.215c3.809-.87 7.076-.496 9.713 1.115a.623.623 0 01.206.857zm1.223-2.722a.78.78 0 01-1.072.257c-2.687-1.652-6.785-2.131-9.965-1.166a.78.78 0 01-.452-1.493c3.632-1.102 8.147-.568 11.233 1.33a.78.78 0 01.256 1.072zm.105-2.835C14.692 8.95 9.375 8.775 6.297 9.71a.937.937 0 11-.543-1.794c3.532-1.072 9.404-.865 13.115 1.338a.937.937 0 01-.955 1.613z" />
                </svg>
                <span>Putar di Spotify</span>
              </a>
            </div>
          </div>
        </div>
      )}

<<<<<<< HEAD
      {/* FOOTER */}
      <footer className="border-t border-slate-800 bg-slate-900 py-4 text-center text-xs text-slate-400">
        <p>© 2026 Indo Viral Old (1990 - 2010)</p>
=======
      {/* 5. MODAL LIVE SPARQL 1.1 QUERY */}
      {showSparqlModal && (
        <div
          onClick={() => setShowSparqlModal(false)}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-zinc-900 border border-white/10 rounded-2xl max-w-2xl w-full overflow-hidden shadow-2xl shadow-black/70"
          >
            <div className="px-5 py-4 border-b border-white/[0.08] flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-white">Live SPARQL 1.1 Query</h3>
                <p className="text-[11px] font-mono text-zinc-400 mt-0.5">{endpoint}</p>
              </div>
              <button
                onClick={() => setShowSparqlModal(false)}
                className="w-8 h-8 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-400 hover:text-white flex items-center justify-center text-xs transition cursor-pointer"
              >
                ✕
              </button>
            </div>

            <div className="p-5">
              <div className="flex items-center justify-between mb-3 text-xs">
                <span
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full font-medium border ${
                    dataSource === 'fuseki'
                      ? 'bg-emerald-500/10 text-emerald-300 border-emerald-500/25'
                      : 'bg-amber-500/10 text-amber-300 border-amber-500/25'
                  }`}
                >
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${
                      dataSource === 'fuseki' ? 'bg-emerald-400' : 'bg-amber-400'
                    }`}
                  />
                  {dataSource === 'fuseki'
                    ? 'Sumber Aktif: Apache Jena Fuseki'
                    : 'Sumber Aktif: Local RDF Fallback'}
                </span>

                <button
                  onClick={handleCopySparql}
                  className="px-3 py-1 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-200 border border-white/10 text-xs font-medium transition cursor-pointer"
                >
                  {copiedSparql ? 'Tersalin ✓' : 'Salin Query'}
                </button>
              </div>

              <pre className="p-4 rounded-xl bg-zinc-950 border border-white/[0.08] text-[11px] sm:text-xs font-mono text-amber-200/90 overflow-x-auto max-h-80 leading-relaxed">
                {sparqlQuery || '# Ketik pencarian atau pilih genre untuk melihat query SPARQL 1.1'}
              </pre>
            </div>
          </div>
        </div>
      )}

      {/* 6. FOOTER */}
      <footer className="border-t border-white/[0.06] bg-zinc-950 py-6 text-center text-xs text-zinc-500">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-2">
          <p>&copy; 2026 Indo Viral Old (1990–2010) — Kelompok 4</p>
          <p className="text-zinc-600">
            Web Semantik • RDF / Turtle • SPARQL 1.1 • Apache Jena Fuseki
          </p>
        </div>
>>>>>>> origin/ui/ux
      </footer>
    </div>
  );
}