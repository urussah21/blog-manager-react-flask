from flask import Flask, request, jsonify
from flask_cors import CORS
from flask_jwt_extended import JWTManager, create_access_token, jwt_required, get_jwt_identity
import sqlite3
import logging
from datetime import timedelta

app = Flask(__name__)
CORS(app)

# -----------------------
#  Logging Configuration
# -----------------------
logging.basicConfig(
    filename="app.log",
    level=logging.INFO,
    format="%(asctime)s - %(levelname)s - %(message)s"
)

def log_error(e):
    logging.error(str(e))

# -----------------------
#  JWT Configuration
# -----------------------
app.config["JWT_SECRET_KEY"] = "super-secret-key"  # Change this to a strong secret in production
app.config["JWT_ACCESS_TOKEN_EXPIRES"] = timedelta(hours=1)
jwt = JWTManager(app)

# -----------------------
#  Database Helper
# -----------------------
def get_db():
    conn = sqlite3.connect("blog.db")
    conn.row_factory = sqlite3.Row
    return conn

# Auto-create tables
with get_db() as db:
    db.execute("""
        CREATE TABLE IF NOT EXISTS posts (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            title TEXT NOT NULL,
            content TEXT NOT NULL,
            author TEXT
        )
    """)
    db.execute("""
        CREATE TABLE IF NOT EXISTS users (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            username TEXT UNIQUE NOT NULL,
            password TEXT NOT NULL
        )
    """)
    # Add a default user if not exists
    user = db.execute("SELECT * FROM users WHERE username=?", ("admin",)).fetchone()
    if not user:
        db.execute("INSERT INTO users (username, password) VALUES (?, ?)", ("admin", "admin123"))
    db.commit()

# -----------------------
#  Authentication Endpoint
# -----------------------
@app.post("/api/login")
def login():
    try:
        data = request.json or {}  # Ensure it's always a dict

        username = data.get("username", "").strip()
        password = data.get("password", "").strip()
        if not username or not password:
            return jsonify({"error": "Username and password required"}), 400

        db = get_db()
        user = db.execute(
            "SELECT * FROM users WHERE username=? AND password=?",
            (username, password)
        ).fetchone()
        if not user:
            return jsonify({"error": "Invalid credentials"}), 401

        token = create_access_token(identity=username)
        return jsonify({"access_token": token})

    except Exception as e:
        log_error(e)
        return jsonify({"error": "Server error"}), 500

# -----------------------
#  Posts Endpoints (Protected)
# -----------------------
@app.get("/api/posts")
def get_posts():
    try:
        db = get_db()
        posts = db.execute("SELECT * FROM posts ORDER BY id DESC").fetchall()
        return jsonify([dict(p) for p in posts])
    except Exception as e:
        log_error(e)
        return jsonify({"error": "Server error"}), 500

@app.get("/api/posts/<int:id>")
def get_post(id):
    try:
        db = get_db()
        p = db.execute("SELECT * FROM posts WHERE id=?", (id,)).fetchone()
        if not p:
            return jsonify({"error": "Post not found"}), 404
        return jsonify(dict(p))
    except Exception as e:
        log_error(e)
        return jsonify({"error": "Server error"}), 500

@app.post("/api/posts")
@jwt_required()
def add_post():
    try:
        data = request.json or {}  # Always a dict
        title = data.get("title", "").strip()
        content = data.get("content", "").strip()
        author = get_jwt_identity()

        if not title:
            return jsonify({"error": "Title is required"}), 400
        if not content:
            return jsonify({"error": "Content is required"}), 400

        db = get_db()
        db.execute("INSERT INTO posts (title, content, author) VALUES (?, ?, ?)", (title, content, author))
        db.commit()
        return jsonify({"message": "Post added successfully"}), 201
    except Exception as e:
        log_error(e)
        return jsonify({"error": "Server error"}), 500

@app.put("/api/posts/<int:id>")
@jwt_required()
def update_post(id):
    try:
        data = request.json or {}  # Always a dict
        title = data.get("title", "").strip()
        content = data.get("content", "").strip()
        author = get_jwt_identity()

        if not title:
            return jsonify({"error": "Title is required"}), 400
        if not content:
            return jsonify({"error": "Content is required"}), 400

        db = get_db()
        db.execute("UPDATE posts SET title=?, content=?, author=? WHERE id=?", (title, content, author, id))
        db.commit()
        return jsonify({"message": "Post updated successfully"})
    except Exception as e:
        log_error(e)
        return jsonify({"error": "Server error"}), 500

@app.delete("/api/posts/<int:id>")
@jwt_required()
def delete_post(id):
    try:
        db = get_db()
        db.execute("DELETE FROM posts WHERE id=?", (id,))
        db.commit()
        return jsonify({"message": "Post deleted successfully"})
    except Exception as e:
        log_error(e)
        return jsonify({"error": "Server error"}), 500

#if __name__ == "__main__":
    app.run(debug=True)

if __name__ == "__main__":
    app.run(host="0.0.0.0", port=5000)
