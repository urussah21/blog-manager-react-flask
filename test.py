import pytest
from app import app
import json

@pytest.fixture
def client():
    app.config['TESTING'] = True
    with app.test_client() as client:
        yield client

# -------------------- Login Tests --------------------
def test_login_success(client):
    res = client.post("/api/login", json={"username": "admin", "password": "admin123"})
    data = res.get_json()
    assert res.status_code == 200
    assert "access_token" in data

def test_login_fail(client):
    res = client.post("/api/login", json={"username": "admin", "password": "wrongpass"})
    data = res.get_json()
    assert res.status_code == 401
    assert data["error"] == "Invalid credentials"

def test_login_missing_fields(client):
    res = client.post("/api/login", json={})
    data = res.get_json()
    assert res.status_code == 400
    assert data["error"] == "Username and password required"

# -------------------- Posts Tests --------------------
def test_get_posts_empty(client):
    res = client.get("/api/posts")
    data = res.get_json()
    assert res.status_code == 200
    assert isinstance(data, list)

def test_add_post_requires_auth(client):
    res = client.post("/api/posts", json={"title": "Test", "content": "Content"})
    data = res.get_json()
    assert res.status_code == 401  # JWT required

def test_add_edit_delete_post(client):
    # Login first
    res = client.post("/api/login", json={"username": "admin", "password": "admin123"})
    token = res.get_json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    # Add post
    res = client.post("/api/posts", json={"title": "My Post", "content": "Content"}, headers=headers)
    data = res.get_json()
    assert res.status_code == 201
    assert data["message"] == "Post added successfully"

    # Get posts to find ID
    res = client.get("/api/posts")
    post_id = res.get_json()[0]["id"]

    # Edit post
    res = client.put(f"/api/posts/{post_id}", json={"title": "Updated", "content": "Updated Content"}, headers=headers)
    data = res.get_json()
    assert res.status_code == 200
    assert data["message"] == "Post updated successfully"

    # Delete post
    res = client.delete(f"/api/posts/{post_id}", headers=headers)
    data = res.get_json()
    assert res.status_code == 200
    assert data["message"] == "Post deleted successfully"

def test_add_post_missing_fields(client):
    res = client.post("/api/login", json={"username": "admin", "password": "admin123"})
    token = res.get_json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    # Missing title
    res = client.post("/api/posts", json={"title": "", "content": "Content"}, headers=headers)
    data = res.get_json()
    assert res.status_code == 400
    assert data["error"] == "Title is required"

    # Missing content
    res = client.post("/api/posts", json={"title": "Title", "content": ""}, headers=headers)
    data = res.get_json()
    assert res.status_code == 400
    assert data["error"] == "Content is required"

def test_edit_post_missing_fields(client):
    # Login first
    res = client.post("/api/login", json={"username": "admin", "password": "admin123"})
    token = res.get_json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    # Add a post to edit
    res = client.post("/api/posts", json={"title": "Temp", "content": "Temp Content"}, headers=headers)
    post_id = client.get("/api/posts").get_json()[0]["id"]

    # Missing title
    res = client.put(f"/api/posts/{post_id}", json={"title": "", "content": "New Content"}, headers=headers)
    data = res.get_json()
    assert res.status_code == 400
    assert data["error"] == "Title is required"

    # Missing content
    res = client.put(f"/api/posts/{post_id}", json={"title": "New Title", "content": ""}, headers=headers)
    data = res.get_json()
    assert res.status_code == 400
    assert data["error"] == "Content is required"

    # Clean up
    client.delete(f"/api/posts/{post_id}", headers=headers)
