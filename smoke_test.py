"""
Smoke test untuk Fashion BI Dashboard.

Menjalankan:
    python smoke_test.py

Melakukan verifikasi cepat melalui Flask test client:
  1. SPA (frontend React build) disajikan di '/'.
  2. SPA fallback routing untuk path non-API (mis. /network).
  3. Endpoint API database berfungsi (bundling stats & rules).
  4. Endpoint API yang tidak dikenal mengembalikan JSON 404.
"""
from app import create_app

app = create_app()
c = app.test_client()


def check(label, condition):
    status = 'PASS' if condition else 'FAIL'
    print(f'[{status}] {label}')
    if not condition:
        raise SystemExit(f'Smoke test gagal pada: {label}')


r = c.get('/')
check('GET / menyajikan SPA', r.status_code == 200 and b'<div id="root"></div>' in r.data)

r2 = c.get('/network')
check('GET /network fallback SPA', r2.status_code == 200)

r3 = c.get('/api/bundling/stats')
check('GET /api/bundling/stats', r3.status_code == 200)

r4 = c.get('/api/bundling/?confidence=0.7&liftMin=1')
data = r4.get_json()
check('GET /api/bundling/ mengembalikan list', r4.status_code == 200 and isinstance(data, list))

r5 = c.get('/api/no-such')
check('GET /api/no-such JSON 404', r5.status_code == 404 and r5.get_json() == {'error': 'Not found'})

print('\nSemua pemeriksaan lulus.')