from flask import Blueprint, jsonify, request
from app.db import get_db
import ast
import traceback

bp = Blueprint('recommend', __name__, url_prefix='/api/recommend')

@bp.route('/products')
def get_all_products():
    """Get list of all unique products"""
    try:
        conn = get_db()
        cur = conn.cursor()
        
        # Get unique products from association rules
        cur.execute("""
            SELECT DISTINCT antecedents FROM association_rule
            UNION
            SELECT DISTINCT consequents FROM association_rule
            ORDER BY 1
        """)
        
        rows = cur.fetchall()
        products = set()
        
        for row in rows:
            try:
                items = ast.literal_eval(row[0]) if isinstance(row[0], str) else list(row[0])
                if isinstance(items, list):
                    products.update(items)
                elif isinstance(items, (set, frozenset)):
                    products.update(list(items))
            except:
                continue
        
        return jsonify(sorted(list(products)))
        
    except Exception as e:
        print(f"ERROR in get_all_products: {e}")
        traceback.print_exc()
        return jsonify({'error': str(e)}), 500

@bp.route('/suggest')
def get_recommendations():
    """Get product recommendations based on selected products"""
    try:
        conn = get_db()
        cur = conn.cursor()
        
        # Get selected products from query params (comma-separated)
        selected = request.args.get('products', '').split(',')
        selected = [p.strip() for p in selected if p.strip()]
        
        if not selected:
            return jsonify([])
        
        min_confidence = float(request.args.get('min_confidence', 0.7))
        min_lift = float(request.args.get('min_lift', 1.0))
        
        # Find rules where antecedents contain ANY of the selected products
        cur.execute("""
            SELECT 
                antecedents,
                consequents,
                confidence,
                lift,
                support
            FROM association_rule
            WHERE confidence >= %s AND lift >= %s
            ORDER BY confidence DESC, lift DESC
            LIMIT 50
        """, (min_confidence, min_lift))
        
        rows = cur.fetchall()
        recommendations = {}
        
        for row in rows:
            try:
                antecedents = ast.literal_eval(row[0]) if isinstance(row[0], str) else list(row[0])
                consequents = ast.literal_eval(row[1]) if isinstance(row[1], str) else list(row[1])
                
                if not isinstance(antecedents, list):
                    antecedents = list(antecedents)
                if not isinstance(consequents, list):
                    consequents = list(consequents)
                
                # Check if any selected product is in antecedents
                if any(prod in antecedents for prod in selected):
                    for conseq in consequents:
                        # Don't recommend products already selected
                        if conseq not in selected:
                            if conseq not in recommendations or recommendations[conseq]['confidence'] < row[2]:
                                recommendations[conseq] = {
                                    'product': conseq,
                                    'confidence': float(row[2]),
                                    'lift': float(row[3]),
                                    'support': float(row[4]),
                                    'based_on': antecedents
                                }
            except Exception as e:
                print(f"Error parsing row: {e}")
                continue
        
        # Sort by confidence and return top 10
        result = sorted(recommendations.values(), key=lambda x: x['confidence'], reverse=True)[:10]
        
        return jsonify(result)
        
    except Exception as e:
        print(f"ERROR in get_recommendations: {e}")
        traceback.print_exc()
        return jsonify({'error': str(e)}), 500

@bp.route('/similar')
def get_similar_products():
    """Get products frequently bought with the selected product"""
    try:
        conn = get_db()
        cur = conn.cursor()
        
        product = request.args.get('product', '')
        if not product:
            return jsonify([])
        
        # Find all rules containing this product
        cur.execute("""
            SELECT 
                antecedents,
                consequents,
                confidence,
                lift
            FROM association_rule
            WHERE antecedents LIKE %s OR consequents LIKE %s
            ORDER BY lift DESC
            LIMIT 20
        """, (f'%{product}%', f'%{product}%'))
        
        rows = cur.fetchall()
        similar = {}
        
        for row in rows:
            try:
                antecedents = ast.literal_eval(row[0]) if isinstance(row[0], str) else list(row[0])
                consequents = ast.literal_eval(row[1]) if isinstance(row[1], str) else list(row[1])
                
                if not isinstance(antecedents, list):
                    antecedents = list(antecedents)
                if not isinstance(consequents, list):
                    consequents = list(consequents)
                
                all_products = set(antecedents + consequents)
                all_products.discard(product)
                
                for prod in all_products:
                    if prod not in similar:
                        similar[prod] = {
                            'product': prod,
                            'strength': float(row[3]),
                            'confidence': float(row[2]),
                            'count': 1
                        }
                    else:
                        similar[prod]['count'] += 1
                        similar[prod]['strength'] = max(similar[prod]['strength'], float(row[3]))
            except:
                continue
        
        result = sorted(similar.values(), key=lambda x: (x['count'], x['strength']), reverse=True)[:6]
        
        return jsonify(result)
        
    except Exception as e:
        print(f"ERROR in get_similar_products: {e}")
        traceback.print_exc()
        return jsonify({'error': str(e)}), 500