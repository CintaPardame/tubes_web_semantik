# IndoViral Music Search (1990 - 2010)
### Mesin Pencari Musik Nostalgia Berbasis Web Semantik (RDF, SPARQL, & Apache Jena Fuseki)

Aplikasi Web Semantik untuk pencarian dan eksplorasi lagu-lagu legendaris Indonesia periode 1990–2010 yang viral pada masanya dan masih tetap hits hingga saat ini (misalnya di TikTok, Spotify, Reels, dan konser musik).

---

## 🚀 Fitur Unggulan
1. **Katalog Terpadu 1990–2010**: Semua lagu dari tahun 1990 sampai 2010 digabung menjadi satu katalog lengkap (60 lagu legendaris), tanpa pemisahan tab tahun.
2. **Pencarian Cerdas Toleran Typo (Fuzzy Search)**: Menggunakan algoritma **Levenshtein Distance & N-Gram Scoring**. Jika pengguna salah ketik (contoh: *"shela on 7"*, *"kngn dewa"*, *"terllu manis"*, *"peterpen"*), sistem tetap dapat menemukan lagu yang dimaksud.
3. **Filter Berdasarkan Genre Musik**: Pilihan genre instan seperti *Pop Rock, Pop, Pop Melayu, Alternative Rock, Pop Ballad, Pop Romantis, Slow Rock, Ska Rock, Retro Pop, R&B / Soul, Hard Rock, Pop Komedi*.
4. **Modal Detail Lagu Lengkap**:
   - Judul Lagu & Album
   - **Pencipta Lagu (Composer)**
   - **Penyanyi / Vokalis (Singer)**
   - **Band / Grup Musik**
   - **Tahun Dibuat (1990 - 2010)**
   - **Genre Musik & Kota Asal**
   - **Kenapa Masih Viral & Hits Sekarang**
   - **Pemutar Langsung di Spotify**
5. **Dua Sistem Rekomendasi Terintegrasi**:
   - 🎤 **Lagu dari Penyanyi / Band yang Sama**
   - 🎸 **Rekomendasi Lagu Serupa dengan Genre yang Sama**
   *(Dapat diklik langsung untuk berpindah ke detail lagu tersebut)*.
6. **Inspector Triples RDF & Live SPARQL 1.1**:
   - Melihat relasi semantik *Subject - Predicate - Object* per lagu.
   - Modal Live SPARQL 1.1 Query untuk menyalin syntax query yang dieksekusi secara realtime.
7. **Zero-Crash Hybrid Fallback**: Jika server Apache Jena Fuseki belum aktif, sistem otomatis beralih ke data RDF lokal sehingga demo tetap berjalan lancar.

---

## 🛠️ Arsitektur & Teknologi
- **Frontend / Client**: Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS
- **Triplestore SPARQL Endpoint**: Apache Jena Fuseki (`http://localhost:3030/nostalgia_music/sparql`)
- **Dataset RDF**: Turtle (`data/songs.ttl`) dengan ontologi schema.org & W3C
- **Algoritma Pencarian**: SPARQL 1.1 Protocol + Fuzzy Levenshtein Distance

---

## 📦 Dataset RDF (`data/songs.ttl`)
Dataset memuat 60 lagu karya musisi legendaris tanah air:
- **Dewa 19, Sheila on 7, Slank, Peterpan, Padi, Gigi, Jamrud, Kahitna, Cokelat, Radja, Samsons, D'Masiv, Ungu, Ratu, Naif, Tipe-X, Letto, Ada Band, Kotak, Kerispatih, Vagetoz, Kangen Band, Wali, ST12, Chrisye, Glenn Fredly, Rossa, Project Pop**.

---

## ⚙️ Panduan Menjalankan

### 1. Menjalankan Apache Jena Fuseki
1. Masuk ke folder ekstrak Fuseki (contoh: `Downloads/apache-jena-fuseki-5.1.0/apache-jena-fuseki-5.1.0`).
2. Klik 2x file **`fuseki-server`** (tipe *Windows Batch File*).
3. Buka browser di [http://localhost:3030](http://localhost:3030).
4. Klik **manage datasets** -> **new dataset**:
   - Dataset name: `nostalgia_music`
   - Dataset type: `Persistent (TDB2)` atau `In-memory`
   - Klik **create dataset**.
5. Di dataset `nostalgia_music`, buka tab **upload data**:
   - Pilih file: `data/songs.ttl`
   - Klik **upload now**.

### 2. Menjalankan Aplikasi Next.js
1. Di terminal VS Code:
   ```bash
   npm run dev
   ```
2. Buka browser di [http://localhost:3000](http://localhost:3000).
