from flask import Blueprint, jsonify
from app.db import get_db

bp = Blueprint('rules', __name__, url_prefix='/api/rules')

@bp.route('/')
def get_rules():
    conn = get_db()
    cur = conn.cursor()
    cur.execute("""
        SELECT antecedents, consequents, confidence, lift
        FROM association_rule
        WHERE confidence > 0.7 AND lift > 1.1
        ORDER BY confidence DESC
        LIMIT 20
    """)
    rows = cur.fetchall()

    return jsonify([
        {
            'consequents': list(eval(r[0])),   # ubah frozenset ke list
            'antecedent_support': r[1],
            'consequent_support': r[2],
            'support': r[3],
            'confidence': r[4],
            'lift': r[5]
        }
        for r in rows
    ])