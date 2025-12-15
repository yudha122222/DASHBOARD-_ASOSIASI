from app import create_app
from app.db import get_db

app = create_app()

if __name__ == '__main__':
    with app.app_context():
        conn = get_db()
        cur = conn.cursor()
        cur.execute("SELECT version();")
        print("Connected to:", cur.fetchone()[0])

    app.run(debug=True)