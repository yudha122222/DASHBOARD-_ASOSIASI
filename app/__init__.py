import os
from flask import Flask, send_from_directory, send_file
from flask_cors import CORS
from app.api.routes.bundling import bp as bundling_bp
from app.api.routes.recommend import bp as recommend_bp
from app.db import init_db

# Path ke hasil build frontend React (Vite).
# Jika folder build tidak ada, aplikasi tetap berjalan untuk API-only (mis. saat development frontend).
FRONTEND_DIST = os.path.join(os.path.dirname(__file__), '..', 'frontend', 'dist')


def create_app():
    app = Flask(__name__, static_folder=None)

    # Konfigurasi database
    app.config['DB_NAME'] = 'fashiondb'
    app.config['DB_USER'] = 'postgres'
    app.config['DB_PASSWORD'] = 'indonesia1945'
    app.config['DB_HOST'] = 'localhost'
    app.config['DB_PORT'] = '5432'

    # Izinkan frontend dev server Vite (http://localhost:5173) mengakses API.
    CORS(app, resources={r"/api/*": {"origins": "*"}})

    # Initialize database teardown
    init_db(app)

    # Register API blueprints
    app.register_blueprint(bundling_bp)
    app.register_blueprint(recommend_bp)

    # ---------------------------------------------------------------
    # SPA serving (React build)
    # ---------------------------------------------------------------
    if os.path.isdir(FRONTEND_DIST):
        has_build = os.path.isfile(os.path.join(FRONTEND_DIST, 'index.html'))

        @app.route('/')
        def index():
            if has_build:
                return send_file(os.path.join(FRONTEND_DIST, 'index.html'))
            return {"message": "Frontend belum di-build. Jalankan `cd frontend && npm run build`."}, 200

        @app.route('/assets/<path:filename>')
        def assets(filename):
            return send_from_directory(os.path.join(FRONTEND_DIST, 'assets'), filename)

        @app.errorhandler(404)
        def spa_fallback(_e):
            # Hanya fallback untuk route non-API; endpoint API yang tidak dikenal tetap 404 JSON.
            if request_path_is_api():
                return {"error": "Not found"}, 404
            if has_build:
                return send_file(os.path.join(FRONTEND_DIST, 'index.html'))
            return {"error": "Not found"}, 404
    else:
        # Tanpa build: hanya endpoint API yang aktif.
        @app.route('/')
        def index_no_build():
            return {"message": "Frontend belum di-build. Jalankan `cd frontend && npm run build`."}, 200

    return app


def request_path_is_api():
    from flask import request
    return request.path.startswith('/api')