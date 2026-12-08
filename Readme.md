# IndoViral Music Search (1990 - 2010)
### Mesin Pencari Musik Nostalgia Berbasis Web Semantik (RDF, SPARQL 1.1, & Apache Jena Fuseki)

Aplikasi Web Semantik untuk pencarian dan eksplorasi lagu-lagu legendaris Indonesia periode 1990–2010 yang viral pada masanya dan masih tetap hits hingga saat ini (misalnya di TikTok, Spotify, Reels, dan konser musik).

---

## Fitur Unggulan
1. **Katalog Terpadu 1990–2010 + Pagination**: Menyajikan **200 lagu** di aplikasi (`lib/fallback-data.ts`) dan **208 lagu unik** dalam berkas RDF (`data/songs.ttl`), dilengkapi navigasi **pagination (12 lagu per halaman)** agar katalog ringan dijelajahi.
2. **Pencarian Cerdas Toleran Typo (Fuzzy Search)**: Menggunakan algoritma **Levenshtein Distance** dengan pembobotan per atribut. Jika pengguna salah ketik (contoh: *"shela on 7"*, *"kngn dewa"*, *"terllu manis"*, *"peterpen"*), sistem tetap menemukan lagu yang dimaksud.
3. **Filter 5 Genre Utama**: Pilihan genre instan — *Pop, Romantis, Rock, Slow, Melayu* — lengkap dengan *quick search chips*.
4. **Cover Album Asli**: Cover album diambil secara otomatis menggunakan skrip `scripts/fetch-covers.mjs` dari **iTunes Search API** dan **Deezer Search API** (dengan fallback foto artis di `lib/artist-photos.ts`).
5. **Modal Detail Lagu Lengkap + RDF Triples Inspector**:
   - Cover album, Judul Lagu & Album
   - **Pencipta Lagu (Composer)**, **Penyanyi / Vokalis (Singer)**, **Band / Grup Musik**
   - **Tahun Rilis (1990–2010)**, **Genre Musik**, & **Kota Asal**
   - **Kenapa Masih Hits Sekarang**
   - **Tab RDF Triples**: Melihat relasi semantik *Subject – Predicate – Object* (12 triple per lagu)
   - **Tautan Putar di Spotify**
6. **Dua Sistem Rekomendasi Terintegrasi**:
   - **Lagu Lain dari Penyanyi / Band yang Sama** (maksimal 4 lagu)
   - **Rekomendasi Lagu dengan Genre yang Sama** (maksimal 4 lagu)
7. **Live SPARQL 1.1 Query & Status Sumber Data**:
   - Indikator live di header (`Fuseki Live` atau `Local RDF`).
   - Modal **Live SPARQL 1.1 Query** untuk melihat dan menyalin query SPARQL aktif secara real-time.
8. **Zero-Crash Hybrid Fallback**: Jika server Apache Jena Fuseki belum aktif, sistem otomatis beralih ke data RDF lokal (`lib/fallback-data.ts`) sehingga demo tetap berjalan lancar.

---

## Arsitektur & Teknologi
- **Frontend / Client**: Next.js 16 (App Router), React 19, TypeScript 5, Tailwind CSS 4
- **Triplestore SPARQL Endpoint**: Apache Jena Fuseki (`http://localhost:3030/nostalgia_music/sparql`)
- **Dataset RDF**: Turtle (`data/songs.ttl`) dengan ontologi `schema.org`, `rdf`, `rdfs`, `xsd`, dan namespace lokal `ex` (`http://indoviral.org/music#`)
- **Algoritma Pencarian**: SPARQL 1.1 Protocol + Fuzzy Levenshtein Distance
- **Skrip Cover Album**: `scripts/fetch-covers.mjs` (iTunes & Deezer Search API)

---

## Dataset RDF (`data/songs.ttl`)
Dataset memuat **208 lagu unik** (200 lagu dalam salinan lokal `lib/fallback-data.ts` dari 66 artis/band Indonesia), antara lain:
**Dewa 19, Sheila on 7, Slank, Peterpan, Padi, Gigi, Jamrud, Kahitna, Cokelat, Radja, Samsons, D'Masiv, Ungu, Ratu, Naif, Tipe-X, Letto, Ada Band, Kotak, Kerispatih, Vagetoz, Kangen Band, Wali, ST12, Chrisye, Glenn Fredly, Rossa, Project Pop, Nike Ardilla, Armada, Marcell, Judika, Naff, Drive, Geisha, Seventeen, Ari Lasso, Jikustik, Vierra**, dan lainnya.

---

## Panduan Menjalankan

### 1. Menjalankan Apache Jena Fuseki (Opsional)
1. Masuk ke folder ekstrak Apache Jena Fuseki.
2. Jalankan **`fuseki-server`** (Windows Batch File).
3. Buka browser di `http://localhost:3030`.
4. Klik **manage datasets** -> **new dataset**:
   - Dataset name: `nostalgia_music`
   - Dataset type: `Persistent (TDB2)` atau `In-memory`
   - Klik **create dataset**.
5. Di dataset `nostalgia_music`, buka tab **upload data**:
   - Pilih file: `data/songs.ttl`
   - Klik **upload now**.

### 2. Menjalankan Aplikasi Next.js
1. Install dependencies (cukup sekali di awal):
   ```bash
   npm install
   ```
2. Jalankan server development:
   ```bash
   npm run dev
   ```
3. Buka browser di `http://localhost:3000`.
