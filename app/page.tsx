'use client';

import React, { useState, useEffect, useMemo, useRef } from 'react';
import { Song } from '@/lib/types';
import { FALLBACK_SONGS } from '@/lib/fallback-data';
import { calculateFuzzyScore } from '@/lib/fuzzy';
import { getArtistPhoto } from '@/lib/artist-photos';

const GENRES = [
  { id: 'all', label: 'Semua' },
  { id: 'Pop', label: 'Pop' },
  { id: 'Romantis', label: 'Romantis' },
  { id: 'Rock', label: 'Rock' },
  { id: 'Slow', label: 'Slow' },
  { id: 'Melayu', label: 'Melayu' },
];

const ERAS = [
  { id: 'all', label: 'Semua Era' },
  { id: '90s', label: '1990–1999' },
  { id: '2000s', label: '2000–2010' },
] as const;

type EraId = (typeof ERAS)[number]['id'];
type SortOption = 'default' | 'year_asc' | 'year_desc' | 'title_asc';
type ViewMode = 'grid' | 'list';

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

/** Custom IndoViral Logo Image */
function IndoViralLogo() {
  return (
    <div className="w-10 h-10 rounded-xl bg-white p-1 flex items-center justify-center shrink-0 shadow-xs border border-[#d6ccc0]/40 overflow-hidden">
      <img
        src="/logo-indoviral.jpg"
        alt="Logo IndoViral"
        className="w-full h-full object-contain"
      />
    </div>
  );
}

export default function HomePage() {
  const [query, setQuery] = useState('');
  const [selectedGenre, setSelectedGenre] = useState('all');
  const [selectedEra, setSelectedEra] = useState<EraId>('all');
  const [sortBy, setSortBy] = useState<SortOption>('default');
  const [viewMode, setViewMode] = useState<ViewMode>('grid');
  const [songs, setSongs] = useState<Song[]>(FALLBACK_SONGS);
  const [currentPage, setCurrentPage] = useState(1);
  const [activeSongDetail, setActiveSongDetail] = useState<Song | null>(null);
  const [detailTab, setDetailTab] = useState<'overview' | 'rdf'>('overview');
  const [loading, setLoading] = useState(false);
  const catalogRef = useRef<HTMLDivElement | null>(null);

  // Featured tracks for Hero right showcase
  const featuredTracks = useMemo(() => {
    const ids = ['song_kangen', 'song_dan', 'song_terlalu_manis', 'song_mungkin_nanti'];
    const found = ids
      .map((id) => FALLBACK_SONGS.find((s) => s.id === id))
      .filter((s): s is Song => Boolean(s));
    return found.length >= 4 ? found : FALLBACK_SONGS.slice(0, 4);
  }, []);

  // Popular artists rail with real cover thumbnails
  const popularArtists = useMemo(() => {
    const names = [
      'Dewa 19',
      'Sheila on 7',
      'Peterpan',
      'Ungu',
      'Padi',
      'Slank',
      'Rossa',
      'Kahitna',
      'Gigi',
    ];
    return names
      .map((name) => {
        const artistSongs = FALLBACK_SONGS.filter(
          (s) => s.artist.toLowerCase() === name.toLowerCase()
        );
        if (!artistSongs.length) return null;
        return {
          name,
          count: artistSongs.length,
          cover: artistSongs[0].coverUrl || getArtistPhoto(name),
        };
      })
      .filter((item): item is { name: string; count: number; cover: string } => Boolean(item));
  }, []);

  // Close modal on Escape key
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setActiveSongDetail(null);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const openSongDetail = (song: Song) => {
    setActiveSongDetail(song);
    setDetailTab('overview');
  };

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
          setCurrentPage(1);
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
        setCurrentPage(1);
      } finally {
        setLoading(false);
      }
    };

    const timer = setTimeout(fetchResults, 200);
    return () => clearTimeout(timer);
  }, [query, selectedGenre]);

  // Apply Era filter + Sorting
  const visibleSongs = useMemo(() => {
    let list =
      selectedEra === 'all'
        ? [...songs]
        : songs.filter((s) =>
            selectedEra === '90s'
              ? s.year >= 1990 && s.year <= 1999
              : s.year >= 2000 && s.year <= 2010
          );

    if (sortBy === 'year_asc') {
      list = list.sort((a, b) => a.year - b.year || a.title.localeCompare(b.title));
    } else if (sortBy === 'year_desc') {
      list = list.sort((a, b) => b.year - a.year || a.title.localeCompare(b.title));
    } else if (sortBy === 'title_asc') {
      list = list.sort((a, b) => a.title.localeCompare(b.title));
    }

    return list;
  }, [songs, selectedEra, sortBy]);

  const totalPages = Math.max(1, Math.ceil(visibleSongs.length / ITEMS_PER_PAGE));
  const safePage = Math.min(currentPage, totalPages);

  const paginatedSongs = useMemo(() => {
    const start = (safePage - 1) * ITEMS_PER_PAGE;
    return visibleSongs.slice(start, start + ITEMS_PER_PAGE);
  }, [visibleSongs, safePage]);

  const pageNumbers = useMemo(
    () => getPageNumbers(safePage, totalPages),
    [safePage, totalPages]
  );

  const handlePageChange = (page: number) => {
    const next = Math.max(1, Math.min(page, totalPages));
    setCurrentPage(next);
    catalogRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const resetAllFilters = () => {
    setQuery('');
    setSelectedGenre('all');
    setSelectedEra('all');
    setSortBy('default');
    setCurrentPage(1);
  };

  const handleArtistQuickPick = (artistName: string) => {
    setQuery((prev) => (prev.toLowerCase() === artistName.toLowerCase() ? '' : artistName));
    setCurrentPage(1);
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
  const sameGenreRecommendations = useMemo(() => {
    if (!activeSongDetail) return [];
    return FALLBACK_SONGS.filter(
      (s) =>
        s.id !== activeSongDetail.id &&
        s.genre.toLowerCase() === activeSongDetail.genre.toLowerCase() &&
        s.artist.toLowerCase() !== activeSongDetail.artist.toLowerCase()
    ).slice(0, 4);
  }, [activeSongDetail]);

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

  const primaryFeatured = featuredTracks[0];
  const secondaryFeatured = featuredTracks.slice(1, 4);

  return (
    <div className="min-h-screen bg-[#faf7f2] text-[#1c1917] flex flex-col justify-between">
      {/* 1. EDITORIAL HEADER WITH NEW INDOVIRAL LOGO */}
      <header className="sticky top-0 z-30 bg-[#1c1917] text-[#faf7f2] border-b border-[#2e2925]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <button
            onClick={() => {
              resetAllFilters();
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="flex items-center gap-3 text-left cursor-pointer group"
          >
            <IndoViralLogo />
            <div>
              <div className="flex items-center gap-2">
                <span className="font-serif text-lg font-bold tracking-tight text-white">
                  IndoViral
                </span>
                <span className="px-2 py-0.5 rounded bg-[#2d2723] border border-[#443b34] text-[10px] font-semibold tracking-wider text-[#d99b38]">
                  1990–2010
                </span>
              </div>
              <p className="text-[11px] text-[#a8a29e] hidden sm:block">
                Arsip Musik Nostalgia Indonesia
              </p>
            </div>
          </button>

          <nav className="flex items-center gap-4 text-xs font-medium">
            <button
              onClick={() => {
                setSelectedEra('90s');
                setCurrentPage(1);
                catalogRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
              }}
              className="hidden sm:inline text-[#d6cec2] hover:text-white transition-colors cursor-pointer"
            >
              Era 90-an
            </button>
            <button
              onClick={() => {
                setSelectedEra('2000s');
                setCurrentPage(1);
                catalogRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
              }}
              className="hidden sm:inline text-[#d6cec2] hover:text-white transition-colors cursor-pointer"
            >
              Era 2000-an
            </button>
            <button
              onClick={() =>
                catalogRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
              }
              className="px-3.5 py-1.5 rounded-lg bg-[#a63c1a] hover:bg-[#8e3315] text-white font-semibold transition-colors cursor-pointer"
            >
              Jelajahi Katalog
            </button>
          </nav>
        </div>
      </header>

      {/* 2. BALANCED SPLIT EDITORIAL HERO */}
      <section className="bg-[#f2ece2] border-b border-[#e4ddd1]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 sm:py-11">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            {/* LEFT: HEADLINE + SEARCH + FILTERS */}
            <div className="lg:col-span-7">
              <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-[#a63c1a] mb-2.5">
                <span className="w-6 h-[2px] bg-[#a63c1a]" />
                <span>Koleksi Musik Tanah Air</span>
              </div>

              <h1 className="font-serif text-3xl sm:text-5xl font-bold text-[#1c1917] tracking-tight leading-[1.12]">
                Lagu Legendaris Era 1990–2010
              </h1>
              <p className="mt-3 text-sm sm:text-base text-[#5c554e] max-w-xl leading-relaxed">
                Temukan kembali karya terbaik band dan penyanyi Indonesia — lengkap dengan informasi pencipta, album, tahun rilis, dan rekomendasi lagu serupa.
              </p>

              {/* Search Input + Era Toggle */}
              <div className="mt-6 flex flex-col sm:flex-row gap-2.5 items-stretch sm:items-center">
                <div className="relative flex-1">
                  <svg
                    className="w-4 h-4 text-[#7a7168] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth="2"
                      d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
                    />
                  </svg>
                  <input
                    type="text"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Cari lagu, artis, pencipta, atau album..."
                    className="w-full pl-10 pr-10 py-3 bg-white border border-[#d6ccc0] rounded-xl text-sm text-[#1c1917] placeholder-[#8c8277] shadow-xs focus:outline-none focus:border-[#a63c1a] focus:ring-2 focus:ring-[#a63c1a]/15 transition"
                  />
                  {query && (
                    <button
                      onClick={() => setQuery('')}
                      aria-label="Hapus pencarian"
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 w-7 h-7 rounded-lg text-[#7a7168] hover:text-[#1c1917] hover:bg-[#f2ece2] flex items-center justify-center text-xs transition cursor-pointer"
                    >
                      ✕
                    </button>
                  )}
                </div>

                {/* Era Toggle */}
                <div className="inline-flex p-1 rounded-xl bg-[#e6ddd0] border border-[#d8cec0] self-start shrink-0">
                  {ERAS.map((era) => {
                    const active = selectedEra === era.id;
                    return (
                      <button
                        key={era.id}
                        onClick={() => {
                          setSelectedEra(era.id);
                          setCurrentPage(1);
                        }}
                        className={`px-3 py-2 rounded-lg text-xs font-semibold transition cursor-pointer ${
                          active
                            ? 'bg-[#1c1917] text-white shadow-xs'
                            : 'text-[#5c554e] hover:text-[#1c1917]'
                        }`}
                      >
                        {era.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Genre Filter Pills */}
              <div className="mt-4 flex items-center flex-wrap gap-2">
                {GENRES.map((g) => {
                  const active = selectedGenre === g.id;
                  return (
                    <button
                      key={g.id}
                      onClick={() => setSelectedGenre(g.id)}
                      className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition cursor-pointer border ${
                        active
                          ? 'bg-[#a63c1a] text-white border-[#a63c1a] shadow-xs'
                          : 'bg-white text-[#443e38] border-[#dcd3c6] hover:border-[#b9ae9e] hover:bg-[#faf7f2]'
                      }`}
                    >
                      {g.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* RIGHT: FEATURED EDITORIAL SHOWCASE */}
            {primaryFeatured && (
              <div className="lg:col-span-5">
                <div className="bg-white border border-[#e2d9cb] rounded-2xl p-4 shadow-sm">
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-[#a63c1a]">
                      Pilihan Redaksi
                    </span>
                    <span className="text-[11px] text-[#7a7168] tabular-nums">
                      {primaryFeatured.year} · {primaryFeatured.genre}
                    </span>
                  </div>

                  {/* Primary Featured Track */}
                  <div
                    onClick={() => openSongDetail(primaryFeatured)}
                    className="group flex gap-4 items-center p-2.5 rounded-xl bg-[#faf7f2] hover:bg-[#f2ece2] border border-[#ece5d9] transition cursor-pointer"
                  >
                    <div className="w-20 h-20 rounded-lg overflow-hidden bg-[#e8dfd2] shrink-0 shadow-xs">
                      <img
                        src={primaryFeatured.coverUrl || getArtistPhoto(primaryFeatured.artist)}
                        alt={primaryFeatured.title}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <h2 className="font-serif text-lg font-bold text-[#1c1917] group-hover:text-[#a63c1a] truncate transition-colors">
                        {primaryFeatured.title}
                      </h2>
                      <p className="text-xs font-semibold text-[#5c554e] truncate">
                        {primaryFeatured.artist} — {primaryFeatured.album}
                      </p>
                      <p className="text-[11px] text-[#7a7168] line-clamp-2 mt-1 leading-relaxed">
                        {primaryFeatured.whyViralNow}
                      </p>
                    </div>
                  </div>

                  {/* 3 Mini Featured Tiles */}
                  <div className="mt-3 grid grid-cols-3 gap-2.5">
                    {secondaryFeatured.map((item) => (
                      <button
                        key={item.id}
                        onClick={() => openSongDetail(item)}
                        className="group text-left p-2 rounded-xl bg-[#faf7f2] hover:bg-[#f2ece2] border border-[#ece5d9] transition cursor-pointer"
                      >
                        <div className="w-full aspect-square rounded-lg overflow-hidden bg-[#e8dfd2] mb-2">
                          <img
                            src={item.coverUrl || getArtistPhoto(item.artist)}
                            alt={item.title}
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                          />
                        </div>
                        <p className="text-xs font-bold text-[#1c1917] group-hover:text-[#a63c1a] truncate transition-colors">
                          {item.title}
                        </p>
                        <p className="text-[10px] text-[#6b6258] truncate">{item.artist}</p>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* 3. POPULAR ARTISTS QUICK-FILTER RAIL */}
      <section className="border-b border-[#e8e1d5] bg-[#faf7f2]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-5">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-xs font-bold uppercase tracking-wider text-[#6b6258]">
              Artis &amp; Band Populer
            </h2>
            {query && (
              <button
                onClick={() => setQuery('')}
                className="text-xs font-semibold text-[#a63c1a] hover:underline cursor-pointer"
              >
                Semua Artis
              </button>
            )}
          </div>

          <div className="flex items-center gap-3 overflow-x-auto pb-1">
            {popularArtists.map((artist) => {
              const isSelected = query.toLowerCase() === artist.name.toLowerCase();
              return (
                <button
                  key={artist.name}
                  onClick={() => handleArtistQuickPick(artist.name)}
                  className={`flex items-center gap-2.5 pl-1.5 pr-3.5 py-1.5 rounded-full border transition shrink-0 cursor-pointer ${
                    isSelected
                      ? 'bg-[#1c1917] text-white border-[#1c1917]'
                      : 'bg-white text-[#2e2925] border-[#e2d9cb] hover:border-[#b9ae9e] hover:bg-[#f6f1e9]'
                  }`}
                >
                  <img
                    src={artist.cover}
                    alt={artist.name}
                    className="w-7 h-7 rounded-full object-cover shrink-0"
                  />
                  <div className="text-left">
                    <p className="text-xs font-semibold leading-tight">{artist.name}</p>
                    <p
                      className={`text-[10px] leading-tight ${
                        isSelected ? 'text-[#d99b38]' : 'text-[#857b70]'
                      }`}
                    >
                      {artist.count} lagu
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* 4. CATALOG MAIN */}
      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-8 sm:py-10 w-full flex-1">
        {/* Results Toolbar: Count + Sort + View Switcher */}
        <div
          ref={catalogRef}
          className="scroll-mt-20 flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 mb-6 border-b border-[#e4ddd1]"
        >
          <div className="text-xs text-[#5c554e]">
            Menampilkan{' '}
            <span className="font-bold text-[#1c1917] tabular-nums">
              {visibleSongs.length === 0
                ? '0'
                : `${(safePage - 1) * ITEMS_PER_PAGE + 1}–${Math.min(
                    safePage * ITEMS_PER_PAGE,
                    visibleSongs.length
                  )}`}
            </span>{' '}
            dari{' '}
            <span className="font-bold text-[#1c1917] tabular-nums">{visibleSongs.length}</span>{' '}
            lagu
            {selectedGenre !== 'all' ? ` · ${selectedGenre}` : ''}
            {selectedEra !== 'all'
              ? ` · ${selectedEra === '90s' ? '1990–1999' : '2000–2010'}`
              : ''}
            {query.trim() ? ` · "${query.trim()}"` : ''}
          </div>

          <div className="flex items-center gap-2.5">
            {(query || selectedGenre !== 'all' || selectedEra !== 'all' || sortBy !== 'default') && (
              <button
                onClick={resetAllFilters}
                className="text-xs font-semibold text-[#a63c1a] hover:underline underline-offset-4 cursor-pointer mr-1"
              >
                Reset
              </button>
            )}

            {/* Sort Dropdown */}
            <select
              aria-label="Urutkan lagu"
              value={sortBy}
              onChange={(e) => {
                setSortBy(e.target.value as SortOption);
                setCurrentPage(1);
              }}
              className="px-3 py-1.5 rounded-lg bg-white border border-[#dcd3c6] text-xs font-medium text-[#3f3a34] focus:outline-none focus:border-[#a63c1a] cursor-pointer"
            >
              <option value="default">Urutan: Default</option>
              <option value="year_asc">Tahun: Terlama (1990)</option>
              <option value="year_desc">Tahun: Terbaru (2010)</option>
              <option value="title_asc">Judul: A – Z</option>
            </select>

            {/* Grid / List Toggle */}
            <div className="inline-flex p-0.5 rounded-lg bg-[#ece5d9] border border-[#dcd3c6]">
              <button
                onClick={() => setViewMode('grid')}
                aria-label="Tampilan Grid"
                title="Tampilan Grid"
                className={`p-1.5 rounded-md transition cursor-pointer ${
                  viewMode === 'grid'
                    ? 'bg-white text-[#1c1917] shadow-xs'
                    : 'text-[#6b6258] hover:text-[#1c1917]'
                }`}
              >
                <svg className="w-3.5 h-3.5" fill="currentColor" viewBox="0 0 16 16">
                  <path d="M1 2.5A1.5 1.5 0 0 1 2.5 1h3A1.5 1.5 0 0 1 7 2.5v3A1.5 1.5 0 0 1 5.5 7h-3A1.5 1.5 0 0 1 1 5.5v-3zm8 0A1.5 1.5 0 0 1 10.5 1h3A1.5 1.5 0 0 1 15 2.5v3A1.5 1.5 0 0 1 13.5 7h-3A1.5 1.5 0 0 1 9 5.5v-3zm-8 8A1.5 1.5 0 0 1 2.5 9h3A1.5 1.5 0 0 1 7 10.5v3A1.5 1.5 0 0 1 5.5 15h-3A1.5 1.5 0 0 1 1 13.5v-3zm8 0A1.5 1.5 0 0 1 10.5 9h3a1.5 1.5 0 0 1 1.5 1.5v3a1.5 1.5 0 0 1-1.5 1.5h-3A1.5 1.5 0 0 1 9 13.5v-3z" />
                </svg>
              </button>
              <button
                onClick={() => setViewMode('list')}
                aria-label="Tampilan Daftar"
                title="Tampilan Daftar"
                className={`p-1.5 rounded-md transition cursor-pointer ${
                  viewMode === 'list'
                    ? 'bg-white text-[#1c1917] shadow-xs'
                    : 'text-[#6b6258] hover:text-[#1c1917]'
                }`}
              >
                <svg className="w-3.5 h-3.5" fill="currentColor" viewBox="0 0 16 16">
                  <path
                    fillRule="evenodd"
                    d="M2.5 12a.5.5 0 0 1 .5-.5h10a.5.5 0 0 1 0 1H3a.5.5 0 0 1-.5-.5zm0-4a.5.5 0 0 1 .5-.5h10a.5.5 0 0 1 0 1H3a.5.5 0 0 1-.5-.5zm0-4a.5.5 0 0 1 .5-.5h10a.5.5 0 0 1 0 1H3a.5.5 0 0 1-.5-.5z"
                  />
                </svg>
              </button>
            </div>
          </div>
        </div>

        {/* Catalog Body */}
        {loading ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-5">
            {Array.from({ length: 8 }).map((_, idx) => (
              <div
                key={idx}
                className="bg-white border border-[#e6dfd3] rounded-xl p-3 animate-pulse"
              >
                <div className="w-full aspect-square rounded-lg bg-[#ede6db] mb-3" />
                <div className="h-4 bg-[#ede6db] rounded w-3/4 mb-2" />
                <div className="h-3 bg-[#f2ece2] rounded w-1/2" />
              </div>
            ))}
          </div>
        ) : visibleSongs.length === 0 ? (
          <div className="py-14 px-6 text-center bg-white border border-[#e4ddd1] rounded-2xl max-w-md mx-auto">
            <p className="font-serif text-lg font-bold text-[#1c1917]">Lagu tidak ditemukan</p>
            <p className="text-xs text-[#5c554e] mt-1.5">
              Coba ubah kata kunci pencarian, genre, atau rentang era.
            </p>
            <button
              onClick={resetAllFilters}
              className="mt-4 px-4 py-2 bg-[#1c1917] hover:bg-[#332e2a] text-white text-xs font-semibold rounded-lg transition cursor-pointer"
            >
              Tampilkan semua lagu
            </button>
          </div>
        ) : (
          <>
            {viewMode === 'grid' ? (
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-5">
                {paginatedSongs.map((song) => {
                  const coverImg = song.coverUrl || getArtistPhoto(song.artist);

                  return (
                    <article
                      key={song.id}
                      onClick={() => openSongDetail(song)}
                      className="group bg-white border border-[#e6dfd3] hover:border-[#c6baaa] rounded-xl p-3 shadow-xs hover:shadow-md transition-all duration-200 cursor-pointer flex flex-col justify-between"
                    >
                      <div>
                        <div className="w-full aspect-square rounded-lg overflow-hidden bg-[#ede6db] mb-3 relative">
                          <img
                            src={coverImg}
                            alt={`${song.title} - ${song.artist}`}
                            className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-104"
                            loading="lazy"
                          />
                          <div className="absolute bottom-2.5 right-2.5 w-9 h-9 rounded-full bg-[#a63c1a] text-white flex items-center justify-center shadow-md opacity-0 translate-y-1.5 group-hover:opacity-100 group-hover:translate-y-0 transition-all duration-200">
                            <svg className="w-3.5 h-3.5 ml-0.5" fill="currentColor" viewBox="0 0 24 24">
                              <path d="M8 5v14l11-7z" />
                            </svg>
                          </div>
                        </div>

                        <h3 className="font-serif font-bold text-[#1c1917] text-sm sm:text-base leading-snug truncate group-hover:text-[#a63c1a] transition-colors">
                          {song.title}
                        </h3>
                        <p className="text-xs font-semibold text-[#5c554e] truncate mt-0.5">
                          {song.artist}
                        </p>
                        <p className="text-[11px] text-[#857b70] truncate mt-1">
                          {song.album} · {song.composer}
                        </p>
                      </div>

                      <div className="mt-3 pt-2.5 border-t border-[#f0e9de] flex items-center justify-between gap-2 text-[11px]">
                        <span className="px-2 py-0.5 rounded-md bg-[#f2ece2] text-[#4d463f] font-medium truncate">
                          {song.genre}
                        </span>
                        <span className="text-[#7a7168] font-semibold tabular-nums shrink-0">
                          {song.year}
                        </span>
                      </div>
                    </article>
                  );
                })}
              </div>
            ) : (
              /* EDITORIAL TRACKLIST VIEW */
              <div className="bg-white border border-[#e4ddd1] rounded-2xl overflow-hidden shadow-xs">
                <div className="divide-y divide-[#efe9df]">
                  {paginatedSongs.map((song, idx) => {
                    const coverImg = song.coverUrl || getArtistPhoto(song.artist);
                    const rowNum = (safePage - 1) * ITEMS_PER_PAGE + idx + 1;

                    return (
                      <div
                        key={song.id}
                        onClick={() => openSongDetail(song)}
                        className="group px-4 py-3 hover:bg-[#faf7f2] transition-colors cursor-pointer flex items-center gap-3.5"
                      >
                        <span className="w-6 text-right text-xs font-mono text-[#9c9286] tabular-nums shrink-0">
                          {rowNum}
                        </span>
                        <img
                          src={coverImg}
                          alt={song.title}
                          className="w-11 h-11 rounded-lg object-cover bg-[#ede6db] shrink-0"
                          loading="lazy"
                        />
                        <div className="min-w-0 flex-1">
                          <h3 className="font-serif font-bold text-sm text-[#1c1917] group-hover:text-[#a63c1a] truncate transition-colors">
                            {song.title}
                          </h3>
                          <p className="text-xs text-[#6b6258] truncate">
                            {song.artist} · <span className="text-[#857b70]">{song.album}</span>
                          </p>
                        </div>
                        <div className="hidden md:block text-xs text-[#7a7168] truncate max-w-[180px]">
                          {song.composer}
                        </div>
                        <span className="hidden sm:inline-block px-2.5 py-0.5 rounded-md bg-[#f2ece2] text-[#4d463f] text-[11px] font-medium shrink-0">
                          {song.genre}
                        </span>
                        <span className="text-xs font-semibold text-[#6b6258] tabular-nums w-10 text-right shrink-0">
                          {song.year}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Pagination */}
            {totalPages > 1 && (
              <nav
                aria-label="Navigasi halaman"
                className="mt-9 pt-5 border-t border-[#e4ddd1] flex flex-col sm:flex-row items-center justify-between gap-4"
              >
                <p className="text-xs text-[#6b6258] tabular-nums">
                  Halaman <span className="font-semibold text-[#1c1917]">{safePage}</span> dari{' '}
                  <span className="font-semibold text-[#1c1917]">{totalPages}</span>
                </p>

                <div className="flex items-center flex-wrap justify-center gap-1.5">
                  <button
                    onClick={() => handlePageChange(safePage - 1)}
                    disabled={safePage === 1}
                    className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-white text-[#3f3a34] border border-[#dcd3c6] hover:bg-[#f2ece2] disabled:opacity-40 disabled:pointer-events-none transition cursor-pointer"
                  >
                    &larr; Sebelumnya
                  </button>

                  {pageNumbers.map((item, idx) =>
                    item === 'ellipsis' ? (
                      <span
                        key={`ellipsis-${idx}`}
                        className="px-2 py-1 text-xs text-[#857b70] select-none"
                      >
                        …
                      </span>
                    ) : (
                      <button
                        key={item}
                        onClick={() => handlePageChange(item)}
                        aria-current={item === safePage ? 'page' : undefined}
                        className={`min-w-[34px] h-[32px] px-2.5 rounded-lg text-xs font-semibold transition cursor-pointer tabular-nums border ${
                          item === safePage
                            ? 'bg-[#1c1917] text-white border-[#1c1917]'
                            : 'bg-white text-[#4d463f] border-[#dcd3c6] hover:bg-[#f2ece2]'
                        }`}
                      >
                        {item}
                      </button>
                    )
                  )}

                  <button
                    onClick={() => handlePageChange(safePage + 1)}
                    disabled={safePage === totalPages}
                    className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-white text-[#3f3a34] border border-[#dcd3c6] hover:bg-[#f2ece2] disabled:opacity-40 disabled:pointer-events-none transition cursor-pointer"
                  >
                    Berikutnya &rarr;
                  </button>
                </div>
              </nav>
            )}
          </>
        )}
      </main>

      {/* 5. MODAL DETAIL LAGU */}
      {activeSongDetail && (
        <div
          onClick={() => setActiveSongDetail(null)}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#1c1917]/65 backdrop-blur-xs"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white border border-[#dfd7ca] rounded-2xl max-w-2xl w-full max-h-[88vh] flex flex-col overflow-hidden shadow-2xl"
          >
            {/* Modal Header */}
            <div className="p-5 sm:p-6 bg-[#f6f1e9] border-b border-[#e4ddd1]">
              <div className="flex items-start justify-between gap-4">
                <div className="flex flex-col sm:flex-row gap-4 items-start min-w-0">
                  <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-xl overflow-hidden bg-[#e8dfd2] border border-[#dcd3c6] shrink-0 shadow-xs">
                    <img
                      src={activeSongDetail.coverUrl || getArtistPhoto(activeSongDetail.artist)}
                      alt={activeSongDetail.title}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center flex-wrap gap-2 text-xs">
                      <span className="px-2.5 py-0.5 rounded-full bg-[#a63c1a] text-white font-semibold">
                        {activeSongDetail.genre}
                      </span>
                      <span className="font-semibold text-[#5c554e] tabular-nums">
                        {activeSongDetail.year}
                      </span>
                      <span className="text-[#857b70]">· {activeSongDetail.origin}</span>
                    </div>
                    <h2 className="font-serif text-xl sm:text-2xl font-bold text-[#1c1917] mt-1.5 leading-snug">
                      {activeSongDetail.title}
                    </h2>
                    <p className="text-sm text-[#443e38] mt-0.5">
                      <span className="font-semibold text-[#1c1917]">{activeSongDetail.artist}</span>{' '}
                      · Album &ldquo;{activeSongDetail.album}&rdquo;
                    </p>
                    <p className="text-xs text-[#5c554e] mt-2 leading-relaxed">
                      {activeSongDetail.description}
                    </p>
                  </div>
                </div>

                <button
                  onClick={() => setActiveSongDetail(null)}
                  aria-label="Tutup"
                  className="w-8 h-8 rounded-lg bg-white border border-[#dcd3c6] text-[#5c554e] hover:text-[#1c1917] hover:bg-[#ede6db] flex items-center justify-center text-xs shrink-0 transition cursor-pointer"
                >
                  ✕
                </button>
              </div>

              {/* Tabs */}
              <div className="mt-5 -mb-5 sm:-mb-6 flex items-center gap-6 text-xs font-semibold">
                <button
                  onClick={() => setDetailTab('overview')}
                  className={`pb-3 border-b-2 transition cursor-pointer ${
                    detailTab === 'overview'
                      ? 'border-[#a63c1a] text-[#1c1917]'
                      : 'border-transparent text-[#7a7168] hover:text-[#1c1917]'
                  }`}
                >
                  Ringkasan &amp; Rekomendasi
                </button>
                <button
                  onClick={() => setDetailTab('rdf')}
                  className={`pb-3 border-b-2 transition cursor-pointer ${
                    detailTab === 'rdf'
                      ? 'border-[#a63c1a] text-[#1c1917]'
                      : 'border-transparent text-[#7a7168] hover:text-[#1c1917]'
                  }`}
                >
                  Data RDF ({songTriples.length})
                </button>
              </div>
            </div>

            {/* Modal Body */}
            <div className="p-5 sm:p-6 overflow-y-auto flex-1 space-y-5 bg-white">
              {detailTab === 'overview' ? (
                <>
                  {/* Metadata Grid */}
                  <dl className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
                    {[
                      { label: 'Pencipta Lagu', value: activeSongDetail.composer },
                      { label: 'Penyanyi / Vokalis', value: activeSongDetail.singer },
                      { label: 'Band / Grup Musik', value: activeSongDetail.band },
                      { label: 'Tahun Rilis', value: String(activeSongDetail.year) },
                      { label: 'Genre', value: activeSongDetail.genre },
                      { label: 'Kota Asal', value: activeSongDetail.origin },
                    ].map((item) => (
                      <div
                        key={item.label}
                        className="p-3 rounded-xl bg-[#faf7f2] border border-[#ebe4d9]"
                      >
                        <dt className="text-[11px] text-[#7a7168]">{item.label}</dt>
                        <dd className="text-[#1c1917] font-semibold mt-0.5 truncate">
                          {item.value}
                        </dd>
                      </div>
                    ))}
                  </dl>

                  {/* Why Still Viral */}
                  <div className="p-4 rounded-xl bg-[#f6f1e9] border-l-4 border-[#a63c1a]">
                    <p className="text-xs font-bold text-[#a63c1a] mb-1">
                      Kenapa Masih Hits Sekarang
                    </p>
                    <p className="text-xs sm:text-sm text-[#3f3a34] leading-relaxed">
                      {activeSongDetail.whyViralNow}
                    </p>
                  </div>

                  {/* Same Artist Recommendations */}
                  <div>
                    <h4 className="text-xs font-bold uppercase tracking-wider text-[#7a7168] mb-2.5">
                      Lagu Lain dari {activeSongDetail.artist}
                    </h4>
                    {sameArtistRecommendations.length === 0 ? (
                      <p className="text-xs text-[#857b70] italic">
                        Tidak ada lagu lain dari artis ini.
                      </p>
                    ) : (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        {sameArtistRecommendations.map((rec) => (
                          <button
                            key={rec.id}
                            onClick={() => openSongDetail(rec)}
                            className="group p-2.5 rounded-xl bg-[#faf7f2] hover:bg-[#f2ece2] border border-[#ebe4d9] transition cursor-pointer flex items-center gap-3 text-left"
                          >
                            <img
                              src={rec.coverUrl || getArtistPhoto(rec.artist)}
                              alt={rec.title}
                              className="w-10 h-10 rounded-lg object-cover shrink-0"
                            />
                            <div className="min-w-0 flex-1">
                              <p className="text-xs font-semibold text-[#1c1917] group-hover:text-[#a63c1a] truncate transition-colors">
                                {rec.title}
                              </p>
                              <p className="text-[11px] text-[#6b6258] truncate">
                                {rec.year} · {rec.genre}
                              </p>
                            </div>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Same Genre Recommendations */}
                  <div>
                    <h4 className="text-xs font-bold uppercase tracking-wider text-[#7a7168] mb-2.5">
                      Rekomendasi Genre {activeSongDetail.genre}
                    </h4>
                    {sameGenreRecommendations.length === 0 ? (
                      <p className="text-xs text-[#857b70] italic">
                        Belum ada lagu lain dalam genre ini.
                      </p>
                    ) : (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        {sameGenreRecommendations.map((rec) => (
                          <button
                            key={rec.id}
                            onClick={() => openSongDetail(rec)}
                            className="group p-2.5 rounded-xl bg-[#faf7f2] hover:bg-[#f2ece2] border border-[#ebe4d9] transition cursor-pointer flex items-center gap-3 text-left"
                          >
                            <img
                              src={rec.coverUrl || getArtistPhoto(rec.artist)}
                              alt={rec.title}
                              className="w-10 h-10 rounded-lg object-cover shrink-0"
                            />
                            <div className="min-w-0 flex-1">
                              <p className="text-xs font-semibold text-[#1c1917] group-hover:text-[#a63c1a] truncate transition-colors">
                                {rec.title}
                              </p>
                              <p className="text-[11px] text-[#6b6258] truncate">
                                {rec.artist} · {rec.year}
                              </p>
                            </div>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </>
              ) : (
                <div className="rounded-xl border border-[#e4ddd1] overflow-hidden bg-[#faf7f2]">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-[11px] font-mono">
                      <thead>
                        <tr className="border-b border-[#e4ddd1] bg-[#f2ece2] text-[#4d463f]">
                          <th className="py-2.5 px-3 font-semibold">Predicate</th>
                          <th className="py-2.5 px-3 font-semibold">Object</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#ebe4d9]">
                        {songTriples.map((t, idx) => (
                          <tr key={idx} className="hover:bg-white/70">
                            <td className="py-2 px-3 text-[#a63c1a] font-medium whitespace-nowrap align-top">
                              {t.p}
                            </td>
                            <td className="py-2 px-3 text-[#3f3a34] break-words">{t.o}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>

            {/* Modal Footer */}
            <div className="px-5 sm:px-6 py-3.5 border-t border-[#e4ddd1] bg-[#faf7f2] flex items-center justify-between gap-3">
              <span className="text-[11px] font-mono text-[#7a7168] truncate">
                {activeSongDetail.uri || `ex:${activeSongDetail.id}`}
              </span>
              <a
                href={activeSongDetail.spotifyUrl}
                target="_blank"
                rel="noreferrer"
                className="px-4 py-2 rounded-lg bg-[#1db954] hover:bg-[#1aa34a] text-white font-semibold text-xs transition inline-flex items-center gap-1.5 shrink-0 shadow-xs"
              >
                <span>Putar di Spotify</span>
                <span>↗</span>
              </a>
            </div>
          </div>
        </div>
      )}

      {/* 6. FOOTER */}
      <footer className="bg-[#1c1917] text-[#a8a29e] py-7 text-xs">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="font-serif font-bold text-white text-sm">IndoViral</span>
            <span className="text-[#78716c]">·</span>
            <span>&copy; 2026 Kelompok 4</span>
          </div>
          <p className="text-[#78716c]">Arsip Lagu Legendaris Indonesia 1990–2010</p>
        </div>
      </footer>
    </div>
  );
}
