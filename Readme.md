# IndoViral Music Search (1990 - 2010)
### Mesin Pencari Musik Nostalgia Berbasis Web Semantik (RDF, SPARQL, & Apache Jena)

Aplikasi Web Semantik untuk pencarian dan penjelajahan lagu-lagu legendaris Indonesia (era 1990–2010) yang viral pada masanya dan masih sering hits hingga saat ini (misalnya di TikTok, Spotify, dan media sosial).

---

## 🚀 Fitur Utama
1. **Search Bar Dinamis**: Pencarian berdasarkan judul lagu, nama penyanyi/band, dan album.
2. **Filter Era & Rentang Tahun**: Filter cepat Era 90-an (1990–1999) dan Era 2000-an (2000–2010).
3. **Filter Genre Musik**: Pop, Rock, Slow Rock, Pop Melayu, Pop Dangdut, Ska Rock, Alternatif, Indie Pop, dll.
4. **Live SPARQL Query Inspector**: Fitur interaktif untuk melihat dan menyalin query SPARQL 1.1 yang dibuat dan dieksekusi secara realtime.
5. **Semantic Node Inspector (Triples RDF Viewer)**: Penampil relasi graf semantik per lagu (`Subject - Predicate - Object`) dan rekomendasi lagu terkait berdasarkan kesamaan relasi genre dalam graf.
6. **Integrasi Link Streaming Spotify**: Membuka lagu langsung di Spotify.
7. **Hybrid Fallback Mode**: Jika server Fuseki belum aktif, sistem otomatis beralih ke data fallback RDF sehingga aplikasi tetap dapat didemokan tanpa error.

---

## 🛠️ Arsitektur & Teknologi
- **Frontend / Client**: Next.js (App Router), React 19, TypeScript, Tailwind CSS
- **Semantic Triplestore**: Apache Jena Fuseki (`http://localhost:3030`)
- **Dataset RDF**: Turtle (`.ttl`) menggunakan kosakata standar W3C & schema.org (`schema:MusicRecording`, `schema:byArtist`, `schema:inAlbum`, `schema:genre`, `schema:datePublished`, `ex:whyViralNow`, dll.)
- **Query Language**: SPARQL 1.1 Protocol

---

## 📦 Struktur Folder
```
tubes_web_semantik/
├── app/
│   ├── api/
│   │   └── sparql/
│   │       └── route.ts          # API Route proxy ke Apache Jena Fuseki
│   ├── globals.css               # Styling global & tema dark modern
│   ├── layout.tsx                # Root layout Next.js
│   └── page.tsx                  # Halaman utama search engine & inspector
├── data/
│   └── songs.ttl                 # Dataset RDF 30 lagu viral Indonesia (1990-2010)
├── lib/
│   ├── fallback-data.ts          # Fallback dataset (zero-crash demo)
│   ├── sparql.ts                 # Generator query SPARQL & fetch client
│   └── types.ts                  # Definisi TypeScript Song & SPARQL binding
├── package.json
└── tsconfig.json
```

---

## ⚙️ Panduan Menjalankan

### 1. Menjalankan Apache Jena Fuseki
1. Unduh dan ekstrak **Apache Jena Fuseki**.
2. Jalankan server Fuseki:
   ```bash
   ./fuseki-server
   ```
   *(Secara default Fuseki berjalan di `http://localhost:3030`)*
3. Buka browser ke `http://localhost:3030`.
4. Klik **manage datasets** -> **new dataset**:
   - Dataset name: `nostalgia_music`
   - Dataset type: `Persistent (TDB2)` atau `In-memory`
   - Klik **Create dataset**
5. Masuk ke tab **upload data**, pilih file dataset:
   - File: `data/songs.ttl`
   - Klik **upload now**.
6. Endpoint SPARQL siap diakses di:
   ```
   http://localhost:3030/nostalgia_music/sparql
   ```

### 2. Menjalankan Aplikasi Next.js
1. Pastikan dependensi sudah terinstall:
   ```bash
   npm install
   ```
2. Jalankan server development:
   ```bash
   npm run dev
   ```
3. Buka browser di [http://localhost:3000](http://localhost:3000).

---

## 📝 Contoh Query SPARQL
Mencari lagu pop era 90-an yang viral kembali di media sosial:
```sparql
PREFIX rdf: <http://www.w3.org/1999/02/22-rdf-syntax-ns#>
PREFIX schema: <http://schema.org/>
PREFIX ex: <http://example.org/music#>

SELECT ?id ?name ?artist ?album ?year ?genre ?whyViral ?coverUrl ?spotifyUrl
WHERE {
  ?s a schema:MusicRecording ;
     schema:identifier ?id ;
     schema:name ?name ;
     schema:byArtist ?artist ;
     schema:inAlbum ?album ;
     schema:datePublished ?year ;
     schema:genre ?genre ;
     ex:whyViralNow ?whyViral ;
     ex:coverUrl ?coverUrl ;
     ex:spotifyUrl ?spotifyUrl ;
     ex:era "90s" .
  FILTER (REGEX(?genre, "Pop", "i"))
}
ORDER BY ?year
```
