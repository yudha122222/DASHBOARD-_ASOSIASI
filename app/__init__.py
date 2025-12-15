import os
from flask import Flask, render_template
from app.api.routes.bundling import bp as bundling_bp
from app.api.routes.recommend import bp as recommend_bp
from app.db import init_db

def create_app():
    template_path = os.path.join(os.path.dirname(__file__), '..', 'templates')
    app = Flask(__name__, template_folder=template_path)

    # Konfigurasi database
    app.config['DB_NAME'] = 'fashiondb'
    app.config['DB_USER'] = 'postgres'
    app.config['DB_PASSWORD'] = '1945'
    app.config['DB_HOST'] = 'localhost'
    app.config['DB_PORT'] = '5432'

    # Initialize database teardown
    init_db(app)

    # Register blueprints
    app.register_blueprint(bundling_bp)
    app.register_blueprint(recommend_bp)

    # Routes
    @app.route('/')
    def index():
        return render_template('index.html')
    
    @app.route('/network')
    def network():
        return render_template('network.html')
    
    @app.route('/recommend')
    def recommend():
        return render_template('recommend.html')
    
    @app.route('/visualizations')
    def visualizations():
        return render_template('visualizations.html')

    return app