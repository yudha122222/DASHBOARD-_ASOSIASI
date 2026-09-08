# Fashion BI Dashboard

Dashboard analisis asosiasi (**Market Basket Analysis**) untuk produk fashion.
Backend **Flask + PostgreSQL**, frontend **React (Vite) + Tailwind + Framer Motion**.

## Arsitektur

```
fashion_dashboard/
├── app/                    # Backend Flask
│   ├── __init__.py         # create_app(): CORS, blueprints API, serve SPA build
│   ├── db.py               # Koneksi PostgreSQL (psycopg2)
│   ├── api/routes/         # Endpoint association rules & recommendations
│       ├── bundling.py     #   /api/bundling, /api/bundling/stats
│       └── recommend.py    #   /api/recommend/products|suggest|similar
├── frontend/               # Frontend React SPA (lihat frontend/README.md)
├── run.py                  # Entry point: jalankan aplikasi Flask
├── smoke_test.py           # Verifikasi cepat SPA + API dengan Flask test client
├── config.py               # Konfigurasi (memuat .env; saat ini app pakai konfigurasi internal)
└── requirements.txt
```

## Prasyarat

- Python 3.10+
- PostgreSQL berjalan di `localhost:5432` dengan database `fashiondb`
  (user/password sesuai `app/__init__.py` — sesuaikan bila berbeda)
- Node.js 18+ (hanya untuk frontend)

## Menjalankan

### 1. Backend

```bash
# Aktivasi venv (Windows)
.\.venv\Scripts\Activate.ps1

# Install dependensi Python (sekali saja)
pip install -r requirements.txt
```

### 2. Frontend (React)

```bash
cd frontend
npm install
npm run build   # hasil di frontend/dist -> akan disajikan oleh Flask
```

### 3. Jalankan aplikasi

```bash
python run.py
```

Akses `http://127.0.0.1:5000`.

> **Production-style (disarankan):** pastikan `frontend/dist` sudah di-build
> sebelum `python run.py`. Flask menyajikan SPA dengan fallback route.

> **Development frontend:** jalankan `cd frontend && npm run dev`
> (Vite di `:5173`, proxy API ke Flask di `:5000`).

## Endpoint API

| Method | Path | Deskripsi |
|--------|------|-----------|
| GET | `/api/bundling/?confidence=&product=&liftMin=` | Daftar association rules (max 50) |
| GET | `/api/bundling/stats` | Statistik total rules, avg confidence/lift |
| GET | `/api/recommend/products` | Daftar unik seluruh produk |
| GET | `/api/recommend/suggest?products=&min_confidence=&min_lift=` | Rekomendasi untuk produk terpilih |
| GET | `/api/recommend/similar?product=` | Produk yang sering dibeli bersama suatu produk |

## Verifikasi

```bash
python smoke_test.py
```

Menjalankan pemeriksaan cepat via Flask test client: penyajian SPA, fallback
routing, koneksi API/database, serta 404 JSON untuk path API yang tidak dikenal.

## Catatan

- Kredensial database dikonfigurasi di `app/__init__.py` (konstanta `DB_*`).
- File `.env` tersedia namun backend saat ini menggunakan konfigurasi internal;
  jika ingin memakai `.env`, pindahkan pembacaan konfigurasi ke `create_app()`.
- Folder `templates/` dan `static/` lama berisi UI Jinja versi sebelumnya
  (tidak lagi digunakan, disimpan sebagai arsip).