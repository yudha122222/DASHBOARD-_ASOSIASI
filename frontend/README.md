# Fashion BI Dashboard — Frontend (React + Vite)

Frontend SPA modern untuk dashboard analisis asosiasi produk fashion.
Dibangun dengan **React 18**, **Vite**, **Tailwind CSS**, **Framer Motion**,
**Recharts**, dan **D3**.

## Prasyarat

- Node.js >= 18 (direkomendasikan: versi LTS terbaru)
- npm >= 9

## Install Dependensi

```bash
cd frontend
npm install
```

## Development (dengan Flask backend)

Vite dev server berjalan di `http://localhost:5173` dan meng-proxy permintaan
`/api/*` ke backend Flask di `http://localhost:5000`.

```bash
# Terminal 1 — jalankan backend Flask dahulu
..\.venv\Scripts\python.exe ..\run.py

# Terminal 2 — jalankan dev server frontend
npm run dev
```

Buka `http://localhost:5173`.

## Production Build

```bash
npm run build
```

Hasil build berada di `frontend/dist/`. Flask akan otomatis mendeteksi folder
`dist` dan menyajikannya (dengan SPA fallback untuk semua route non-API).

## Struktur

```
frontend/
├── index.html              # Entry HTML (mount #root)
├── vite.config.js          # Konfigurasi Vite + proxy API ke Flask
├── tailwind.config.js      # Design system (Apple-style palette, shadow)
├── src/
│   ├── main.jsx            # Entry React (Router + mount)
│   ├── App.jsx             # Routing: Layout + 4 halaman
│   ├── index.css           # Tailwind base + komponen util (apple-card, neu-card)
│   ├── api/client.js       # Layer fetch ke endpoint Flask
│   ├── lib/config.js       # Konstanta global (nav items, filter default)
│   ├── components/         # Layout, PageHeader, StatCard, StateViews, dll.
│   └── pages/              # BundlingAnalysis, NetworkGraph, Recommendations,
│                           # Visualizations
```

## Konvensi Pengembangan

- Komponen di `src/components` bersifat reusable dan tidak menampung data API.
- Logika data/API hanya di halaman (`src/pages`) atau layer `src/api`.
- Navigasi menggunakan `react-router-dom`; transisi halaman memakai
  `framer-motion` melalui `PageTransition`.
- Styling memakai Tailwind utility; token warna di `tailwind.config.js`
  (`app.accent`, `app.text`, dll.) sebagai sumber kebenaran tunggal.