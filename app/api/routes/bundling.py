from flask import Blueprint, jsonify, request
from app.db import get_db
import ast

bp = Blueprint('bundling', __name__, url_prefix='/api/bundling')

@bp.route('/')
def get_bundling():
    conn = get_db()
    cur = conn.cursor()

    # Ambil filter dari query params
    confidence_min = float(request.args.get('confidence', 0.7))
    product_filter = request.args.get('product', '')
    lift_min = float(request.args.get('liftMin', 0))

    # Query dengan semua kolom yang dibutuhkan
    query = """
        SELECT 
            antecedents, 
            consequents, 
            antecedent_support,
            consequent_support,
            support,
            confidence, 
            lift
        FROM association_rule
        WHERE confidence >= %s AND lift >= %s
    """
    params = [confidence_min, lift_min]

    # Filter produk jika ada
    if product_filter:
        query += " AND (antecedents LIKE %s OR consequents LIKE %s)"
        params.extend([f"%{product_filter}%", f"%{product_filter}%"])

    query += " ORDER BY confidence DESC, lift DESC LIMIT 50"

    cur.execute(query, params)
    rows = cur.fetchall()

    # Return JSON
    results = []
    for r in rows:
        try:
            results.append({
                'antecedents': ast.literal_eval(r[0]) if isinstance(r[0], str) else list(r[0]),
                'consequents': ast.literal_eval(r[1]) if isinstance(r[1], str) else list(r[1]),
                'antecedent_support': float(r[2]),
                'consequent_support': float(r[3]),
                'support': float(r[4]),
                'confidence': float(r[5]),
                'lift': float(r[6])
            })
        except Exception as e:
            print(f"Error parsing row: {e}")
            continue

    return jsonify(results)

@bp.route('/stats')
def get_stats():
    """Endpoint untuk statistik dashboard"""
    conn = get_db()
    cur = conn.cursor()

    # Total rules
    cur.execute("SELECT COUNT(*) FROM association_rule")
    total_rules = cur.fetchone()[0]

    # Average metrics
    cur.execute("""
        SELECT 
            AVG(confidence) as avg_conf,
            AVG(lift) as avg_lift,
            AVG(support) as avg_support
        FROM association_rule
    """)
    stats = cur.fetchone()

    # Top products in rules
    cur.execute("""
        SELECT antecedents, COUNT(*) as freq
        FROM association_rule
        GROUP BY antecedents
        ORDER BY freq DESC
        LIMIT 5
    """)
    top_antecedents = cur.fetchall()

    return jsonify({
        'total_rules': total_rules,
        'avg_confidence': float(stats[0]) if stats[0] else 0,
        'avg_lift': float(stats[1]) if stats[1] else 0,
        'avg_support': float(stats[2]) if stats[2] else 0,
        'top_products': [
            {'product': ast.literal_eval(t[0]) if isinstance(t[0], str) else list(t[0]), 'count': t[1]} 
            for t in top_antecedents
        ]
    })