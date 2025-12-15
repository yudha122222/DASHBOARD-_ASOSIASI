from flask import Blueprint, jsonify
from app.db import get_db

# definisi blueprint
bp = Blueprint('itemsets', __name__, url_prefix='/api/itemsets')

@bp.route('/')
def get_itemsets():
    conn = get_db()
    cur = conn.cursor()
    cur.execute("SELECT itemsets, support FROM frequent_itemsets ORDER BY support DESC LIMIT 20")
    rows = cur.fetchall()

    # ubah string frozenset jadi list
    return jsonify([
        {'itemset': list(eval(r[0])), 'support': r[1]}
        for r in rows
    ])