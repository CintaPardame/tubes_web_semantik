'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { Song } from '@/lib/types';
import { buildSearchQuery } from '@/lib/sparql';
import { FALLBACK_SONGS } from '@/lib/fallback-data';

export default function HomePage() {
  const [query, setQuery] = useState('');
  const [selectedEra, setSelectedEra] = useState('all');
  const [selectedGenre, setSelectedGenre] = useState('all');
  const [selectedYear, setSelectedYear] = useState('all');
  const [songs, setSongs] = useState<Song[]>(FALLBACK_SONGS);
  const [dataSource, setDataSource] = useState<'fuseki' | 'local_rdf'>('local_rdf');
  const [showSparqlModal, setShowSparqlModal] = useState(false);
  const [activeSongDetail, setActiveSongDetail] = useState<Song | null>(null);
  const [loading, setLoading] = useState(false);

  // Available genres from dataset
  const genres = [
    'all',
    'Pop Rock',
    'Alternative Rock',
    'Pop Ballad',
    'Rock Ballad',
    'R&B / Soul',
    'R&B / Pop Dance',
    'Pop',
    'Pop Melayu',
  ];

  // Available years: 1990 to 2010
  const years = Array.from({ length: 21 }, (_, i) => 1990 + i);

  // Live generated SPARQL Query for the current active filters
  const currentSparqlQuery = useMemo(() => {
    return buildSearchQuery({
      query,
      era: selectedEra,
      genre: selectedGenre,
      year: selectedYear,
    });
  }, [query, selectedEra, selectedGenre, selectedYear]);

  // Fetch search results from Next.js API (connecting to Fuseki or local RDF)
  useEffect(() => {
    const fetchResults = async () => {
      setLoading(true);
      try {
        const params = new URLSearchParams();
        if (query) params.append('q', query);
        if (selectedEra !== 'all') params.append('era', selectedEra);
        if (selectedGenre !== 'all') params.append('genre', selectedGenre);
        if (selectedYear !== 'all') params.append('year', selectedYear);

        const res = await fetch(`/api/sparql?${params.toString()}`);
        if (res.ok) {
          const json = await res.json();
          setSongs(json.data || []);
          setDataSource(json.source || 'local_rdf');
        }
      } catch {
        // Fallback to local filtering
        setSongs(
          FALLBACK_SONGS.filter((s) => {
            if (selectedEra !== 'all' && s.era !== selectedEra) return false;
            if (selectedGenre !== 'all' && !s.genre.toLowerCase().includes(selectedGenre.toLowerCase())) return false;
            if (selectedYear !== 'all' && s.year !== parseInt(selectedYear)) return false;
            if (query) {
              const q = query.toLowerCase();
              return (
                s.title.toLowerCase().includes(q) ||
                s.artist.toLowerCase().includes(q) ||
                s.album.toLowerCase().includes(q)
              );
            }
            return true;
          })
        );
      } finally {
        setLoading(false);
      }
    };

    const timer = setTimeout(fetchResults, 250);
    return () => clearTimeout(timer);
  }, [query, selectedEra, selectedGenre, selectedYear]);

  // Related songs when a detail is active (Semantic graph connection)
  const relatedSongs = useMemo(() => {
    if (!activeSongDetail) return [];
    return FALLBACK_SONGS.filter(
      (s) =>
        s.id !== activeSongDetail.id &&
        (s.genre === activeSongDetail.genre || s.artist === activeSongDetail.artist || s.era === activeSongDetail.era)
    ).slice(0, 3);
  }, [activeSongDetail]);

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col justify-between">
      
      {/* 1. TOP NAVBAR */}
      <header className="border-b border-slate-800/80 bg-slate-950/80 backdrop-blur-md sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-purple-600 to-amber-500 flex items-center justify-center text-xl shadow-lg shadow-purple-900/30">
              📻
            </div>
            <div>
              <span className="font-bold text-lg tracking-tight bg-gradient-to-r from-white via-slate-100 to-slate-400 bg-clip-text text-transparent block">
                IndoViral Music
              </span>
              <span className="text-[10px] text-purple-400 font-mono uppercase tracking-widest block -mt-1">
                Semantic Web Engine • 1990–2010
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {/* SPARQL Endpoint Status Indicator */}
            <div className="flex items-center gap-2 px-3 py-1 rounded-full bg-slate-900 border border-slate-800 text-xs">
              <span
                className={`w-2 h-2 rounded-full ${
                  dataSource === 'fuseki' ? 'bg-emerald-400 animate-pulse' : 'bg-amber-400'
                }`}
              ></span>
              <span className="text-[11px] text-slate-400 hidden sm:inline">
                {dataSource === 'fuseki' ? 'Jena Fuseki Connected' : 'Local RDF Triples'}
              </span>
            </div>

            {/* Tombol Lihat SPARQL Query */}
            <button
              onClick={() => setShowSparqlModal(true)}
              className="px-3 py-1.5 rounded-lg bg-purple-600/20 hover:bg-purple-600/30 border border-purple-500/40 text-purple-300 text-xs font-mono font-medium flex items-center gap-1.5 transition-all"
            >
              <span>⚡</span>
              <span className="hidden sm:inline">Lihat</span> SPARQL Query
            </button>
          </div>
        </div>
      </header>

      {/* 2. HERO SEARCH HEADER */}
      <section className="relative pt-12 pb-8 px-4 text-center overflow-hidden">
        {/* Glow Effects */}
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[250px] bg-purple-600/10 blur-[120px] pointer-events-none rounded-full"></div>

        <div className="relative z-10 max-w-4xl mx-auto">
          <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-purple-900/40 border border-purple-500/30 text-purple-300 text-xs font-semibold mb-4">
            <span>✨</span> Mesin Pencari Musik Berbasis Graf Semantik RDF
          </div>

          <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight mb-3">
            Lagu Indonesia Viral Era{' '}
            <span className="bg-gradient-to-r from-amber-400 via-pink-400 to-purple-400 bg-clip-text text-transparent">
              1990 – 2010
            </span>
          </h1>

          <p className="text-sm text-slate-400 max-w-2xl mx-auto mb-8">
            Temukan lagu-lagu legendaris tanah air yang meledak pada masanya dan masih sering viral di TikTok, Reels, serta Spotify hari ini.
          </p>

          {/* SEARCH INPUT BAR */}
          <div className="relative max-w-2xl mx-auto mb-6">
            <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-slate-400">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
            </div>
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Cari judul lagu, musisi (Sheila on 7, Dewa, Peterpan, Slank...), atau album..."
              className="w-full pl-12 pr-4 py-4 rounded-2xl bg-slate-900/90 border border-slate-700/80 focus:border-purple-500 focus:ring-2 focus:ring-purple-500/30 text-sm sm:text-base text-slate-100 placeholder-slate-500 shadow-2xl focus:outline-none transition-all"
            />
            {query && (
              <button
                onClick={() => setQuery('')}
                className="absolute inset-y-0 right-0 pr-4 flex items-center text-slate-400 hover:text-white"
              >
                ✕
              </button>
            )}
          </div>

          {/* FILTER CONTROLS */}
          <div className="flex flex-wrap items-center justify-center gap-2 max-w-3xl mx-auto">
            
            {/* Filter Era */}
            <div className="inline-flex rounded-xl bg-slate-900 p-1 border border-slate-800 text-xs">
              <button
                onClick={() => setSelectedEra('all')}
                className={`px-3 py-1.5 rounded-lg font-medium transition-all ${
                  selectedEra === 'all' ? 'bg-purple-600 text-white shadow' : 'text-slate-400 hover:text-white'
                }`}
              >
                Semua Era (1990–2010)
              </button>
              <button
                onClick={() => setSelectedEra('1990s')}
                className={`px-3 py-1.5 rounded-lg font-medium transition-all ${
                  selectedEra === '1990s' ? 'bg-purple-600 text-white shadow' : 'text-slate-400 hover:text-white'
                }`}
              >
                📼 Era 90-an
              </button>
              <button
                onClick={() => setSelectedEra('2000s')}
                className={`px-3 py-1.5 rounded-lg font-medium transition-all ${
                  selectedEra === '2000s' ? 'bg-purple-600 text-white shadow' : 'text-slate-400 hover:text-white'
                }`}
              >
                💿 Era 2000-an
              </button>
            </div>

            {/* Filter Genre Dropdown */}
            <select
              value={selectedGenre}
              onChange={(e) => setSelectedGenre(e.target.value)}
              className="text-xs px-3 py-2 rounded-xl bg-slate-900 border border-slate-800 text-slate-300 focus:outline-none focus:border-purple-500"
            >
              <option value="all">Semua Genre</option>
              {genres.filter((g) => g !== 'all').map((g) => (
                <option key={g} value={g}>
                  {g}
                </option>
              ))}
            </select>

            {/* Filter Tahun Rilis */}
            <select
              value={selectedYear}
              onChange={(e) => setSelectedYear(e.target.value)}
              className="text-xs px-3 py-2 rounded-xl bg-slate-900 border border-slate-800 text-slate-300 focus:outline-none focus:border-purple-500"
            >
              <option value="all">Semua Tahun</option>
              {years.map((y) => (
                <option key={y} value={y}>
                  Tahun {y}
                </option>
              ))}
            </select>
          </div>
        </div>
      </section>

      {/* 3. SEARCH RESULTS LIST */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 w-full flex-1">
        
        {/* Results Info Bar */}
        <div className="flex items-center justify-between mb-6 pb-4 border-b border-slate-800/80 text-xs">
          <div className="text-slate-400">
            Ditemukan <span className="font-bold text-purple-400 text-sm">{songs.length}</span> lagu nostalgia viral
            {query && <span> untuk kata kunci &quot;<span className="text-white font-medium">{query}</span>&quot;</span>}
          </div>

          <div className="text-slate-500 flex items-center gap-1 font-mono text-[11px]">
            <span>Filter RDF:</span>
            <span className="text-slate-300 font-semibold uppercase">{selectedEra}</span>
            <span>•</span>
            <span className="text-slate-300 font-semibold">{selectedGenre}</span>
          </div>
        </div>

        {loading ? (
          <div className="py-20 text-center text-slate-500 flex flex-col items-center justify-center gap-3">
            <div className="w-8 h-8 border-2 border-purple-500 border-t-transparent rounded-full animate-spin"></div>
            <p className="text-xs font-mono">Mengeksekusi SPARQL Query...</p>
          </div>
        ) : songs.length === 0 ? (
          <div className="py-20 text-center bg-slate-900/40 rounded-3xl border border-slate-800 p-8 max-w-lg mx-auto">
            <span className="text-4xl block mb-3">🔍</span>
            <h3 className="font-bold text-lg text-white mb-1">Lagu Tidak Ditemukan</h3>
            <p className="text-xs text-slate-400 mb-4">
              Tidak ada hasil yang cocok dengan kueri SPARQL Anda. Coba reset filter era atau genre.
            </p>
            <button
              onClick={() => {
                setQuery('');
                setSelectedEra('all');
                setSelectedGenre('all');
                setSelectedYear('all');
              }}
              className="px-4 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 text-white text-xs font-medium transition-colors"
            >
              Reset Semua Filter
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {songs.map((song) => (
              <div
                key={song.id}
                className="group bg-slate-900/60 hover:bg-slate-900 border border-slate-800/90 hover:border-purple-500/50 rounded-2xl p-4 transition-all duration-300 flex flex-col justify-between shadow-lg hover:shadow-purple-950/20"
              >
                <div>
                  {/* Cover Image & Year Badges */}
                  <div className="relative aspect-square w-full rounded-xl overflow-hidden mb-3 bg-slate-950">
                    <img
                      src={song.coverUrl}
                      alt={song.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />

                    {/* Era & Year Tag */}
                    <div className="absolute top-2.5 left-2.5 flex items-center gap-1.5">
                      <span className="px-2 py-0.5 rounded-md bg-slate-950/80 backdrop-blur-md text-amber-400 text-[10px] font-bold border border-amber-500/30">
                        {song.year}
                      </span>
                      <span className="px-2 py-0.5 rounded-md bg-purple-950/80 backdrop-blur-md text-purple-300 text-[10px] font-semibold border border-purple-500/30">
                        {song.era}
                      </span>
                    </div>

                    <div className="absolute bottom-2.5 right-2.5">
                      <span className="px-2 py-0.5 rounded-md bg-slate-950/80 backdrop-blur-md text-slate-300 text-[10px] font-medium">
                        {song.genre}
                      </span>
                    </div>
                  </div>

                  {/* Title & Artist */}
                  <h3 className="font-bold text-base text-white group-hover:text-purple-300 transition-colors line-clamp-1">
                    {song.title}
                  </h3>
                  <p className="text-xs font-medium text-slate-400 mt-0.5 line-clamp-1">
                    {song.artist} • <span className="text-slate-500">{song.album}</span>
                  </p>

                  {/* Why Viral Now (Kenapa masih hits hari ini) */}
                  <div className="mt-3 p-2.5 rounded-xl bg-slate-950/60 border border-slate-800/60">
                    <span className="text-[10px] uppercase font-bold text-amber-400 tracking-wider block mb-1">
                      🔥 Kenapa Masih Viral?
                    </span>
                    <p className="text-[11px] text-slate-300 leading-snug line-clamp-2">
                      {song.whyViralNow}
                    </p>
                  </div>
                </div>

                {/* Actions: Semantic Inspect & Spotify */}
                <div className="mt-4 pt-3 border-t border-slate-800/80 flex items-center justify-between gap-2">
                  <button
                    onClick={() => setActiveSongDetail(song)}
                    className="flex-1 py-1.5 px-3 rounded-lg bg-slate-800 hover:bg-purple-900/50 text-slate-200 hover:text-purple-200 text-xs font-medium transition-colors flex items-center justify-center gap-1.5"
                  >
                    <span>🔬</span> Detail RDF
                  </button>
                  <a
                    href={song.spotifyUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="p-1.5 rounded-lg bg-emerald-600/20 hover:bg-emerald-600 text-emerald-400 hover:text-white transition-colors"
                    title="Cari di Spotify"
                  >
                    <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
                      <path d="M12 0C5.373 0 0 5.373 0 12s5.373 12 12 12 12-5.373 12-12S18.627 0 12 0zm5.5 17.3c-.2.3-.6.4-.9.2-2.5-1.5-5.6-1.9-9.3-1-.4.1-.7-.2-.8-.5-.1-.4.2-.7.5-.8 4.1-1 7.6-.5 10.3 1.2.3.2.4.6.2.9zm1.5-3.3c-.3.4-.8.5-1.2.3-3.1-1.9-7.8-2.5-11.4-1.3-.5.1-.9-.2-1-.6-.1-.5.2-.9.6-1 4.2-1.3 9.4-.7 12.8 1.4.5.3.6.8.2 1.2zm.1-3.4C15.4 8.4 9 8.2 5.2 9.3c-.6.2-1.2-.2-1.3-.7-.2-.6.2-1.2.7-1.3 4.4-1.3 11.5-1.1 15.7 1.4.5.3.7 1 .4 1.5-.3.4-1 .6-1.6.4z" />
                    </svg>
                  </a>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>

      {/* 4. MODAL DETAIL RDF TRIPLES (Paling disukai dosen saat presentasi) */}
      {activeSongDetail && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-700 w-full max-w-2xl rounded-3xl p-6 sm:p-8 shadow-2xl max-h-[90vh] overflow-y-auto">
            
            <div className="flex items-start justify-between pb-4 border-b border-slate-800">
              <div>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-purple-950 text-purple-300 border border-purple-500/30 uppercase">
                  Semantic Graph Node Inspector
                </span>
                <h2 className="text-xl sm:text-2xl font-bold text-white mt-1">
                  {activeSongDetail.title} — {activeSongDetail.artist}
                </h2>
              </div>
              <button
                onClick={() => setActiveSongDetail(null)}
                className="w-8 h-8 rounded-full bg-slate-800 hover:bg-slate-700 text-slate-300 flex items-center justify-center text-sm"
              >
                ✕
              </button>
            </div>

            {/* Triples List Table */}
            <div className="mt-6">
              <h4 className="text-xs font-mono font-bold text-purple-400 uppercase tracking-wider mb-2">
                Tripel RDF (Subject - Predicate - Object):
              </h4>
              <div className="border border-slate-800 rounded-xl overflow-hidden text-xs font-mono">
                <table className="w-full text-left">
                  <thead className="bg-slate-950 text-slate-400 border-b border-slate-800">
                    <tr>
                      <th className="p-2.5">Predicate</th>
                      <th className="p-2.5">Object Value</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/80 bg-slate-900/40">
                    <tr>
                      <td className="p-2.5 text-purple-300 font-semibold">rdf:type</td>
                      <td className="p-2.5 text-slate-300">ex:Song, schema:MusicRecording</td>
                    </tr>
                    <tr>
                      <td className="p-2.5 text-purple-300 font-semibold">schema:name</td>
                      <td className="p-2.5 text-emerald-300">&quot;{activeSongDetail.title}&quot;</td>
                    </tr>
                    <tr>
                      <td className="p-2.5 text-purple-300 font-semibold">schema:byArtist</td>
                      <td className="p-2.5 text-emerald-300">&quot;{activeSongDetail.artist}&quot;</td>
                    </tr>
                    <tr>
                      <td className="p-2.5 text-purple-300 font-semibold">schema:inAlbum</td>
                      <td className="p-2.5 text-slate-300">&quot;{activeSongDetail.album}&quot;</td>
                    </tr>
                    <tr>
                      <td className="p-2.5 text-purple-300 font-semibold">schema:datePublished</td>
                      <td className="p-2.5 text-amber-300">{activeSongDetail.year} (xsd:gYear)</td>
                    </tr>
                    <tr>
                      <td className="p-2.5 text-purple-300 font-semibold">schema:genre</td>
                      <td className="p-2.5 text-slate-300">&quot;{activeSongDetail.genre}&quot;</td>
                    </tr>
                    <tr>
                      <td className="p-2.5 text-purple-300 font-semibold">ex:era</td>
                      <td className="p-2.5 text-purple-300">&quot;{activeSongDetail.era}&quot;</td>
                    </tr>
                    <tr>
                      <td className="p-2.5 text-purple-300 font-semibold">ex:origin</td>
                      <td className="p-2.5 text-slate-300">&quot;{activeSongDetail.origin}&quot;</td>
                    </tr>
                    <tr>
                      <td className="p-2.5 text-purple-300 font-semibold">ex:whyViralNow</td>
                      <td className="p-2.5 text-slate-300 leading-relaxed">&quot;{activeSongDetail.whyViralNow}&quot;</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>

            {/* Semantic Relationship Recommendations */}
            <div className="mt-6 pt-4 border-t border-slate-800">
              <h4 className="text-xs font-bold text-white mb-2">
                🔗 Rekomendasi Semantik Serupa (Berdasarkan Relasi Genre & Era):
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                {relatedSongs.map((rel) => (
                  <div
                    key={rel.id}
                    onClick={() => setActiveSongDetail(rel)}
                    className="p-2.5 rounded-xl bg-slate-950 border border-slate-800 hover:border-purple-500 cursor-pointer transition-colors"
                  >
                    <span className="font-bold text-xs text-white block truncate">{rel.title}</span>
                    <span className="text-[10px] text-slate-400 block">{rel.artist} • {rel.year}</span>
                    <span className="text-[9px] text-purple-400 font-mono mt-1 block">Relasi: {rel.genre}</span>
                  </div>
                ))}
              </div>
            </div>

          </div>
        </div>
      )}

      {/* 5. MODAL LIVE SPARQL QUERY */}
      {showSparqlModal && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-purple-500/40 w-full max-w-2xl rounded-3xl p-6 sm:p-8 shadow-2xl">
            <div className="flex items-center justify-between pb-4 border-b border-slate-800 mb-4">
              <div>
                <span className="text-xs font-mono font-bold text-purple-400 uppercase">Live SPARQL 1.1 Query</span>
                <h3 className="font-bold text-lg text-white">Query yang Dieksekusi ke Apache Jena</h3>
              </div>
              <button
                onClick={() => setShowSparqlModal(false)}
                className="w-8 h-8 rounded-full bg-slate-800 hover:bg-slate-700 text-slate-300 flex items-center justify-center text-sm"
              >
                ✕
              </button>
            </div>

            <p className="text-xs text-slate-400 mb-3">
              Query ini diperbarui otomatis setiap kali Anda mengetik di search bar atau mengubah filter era/genre:
            </p>

            <pre className="p-4 rounded-xl bg-slate-950 border border-slate-800 text-emerald-400 font-mono text-xs overflow-x-auto leading-relaxed max-h-80">
              {currentSparqlQuery}
            </pre>

            <div className="mt-4 flex items-center justify-between text-xs text-slate-400">
              <span>Endpoint: <code className="text-purple-300">http://localhost:3030/nostalgia_music/sparql</code></span>
              <button
                onClick={() => {
                  navigator.clipboard.writeText(currentSparqlQuery);
                  alert('Query SPARQL berhasil disalin!');
                }}
                className="px-3 py-1.5 rounded-lg bg-purple-600 hover:bg-purple-500 text-white font-medium"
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
        <p className="text-[11px] text-slate-600 mt-1">Built with Next.js, Apache Jena Fuseki, RDF/Turtle, & SPARQL</p>
      </footer>

    </div>
  );
}
