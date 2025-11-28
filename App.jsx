import { Routes, Route, Link, useNavigate, useParams } from "react-router-dom";
import { useEffect, useState } from "react";
import axios from "axios";

// Base API URL
const API_BASE = "http://localhost:5000/api";
const POSTS_API = `${API_BASE}/posts`;
const LOGIN_API = `${API_BASE}/login`;

export default function App() {
  const [token, setToken] = useState(localStorage.getItem("token") || "");
  const nav = useNavigate();

  const handleLogout = () => {
    setToken("");
    localStorage.removeItem("token");
    nav("/login");
  };

  return (
    <div style={{ maxWidth: 600, margin: "20px auto", fontFamily: "Arial, sans-serif" }}>
      <h1 style={{ textAlign: "center" }}>Blog Manager</h1>

      <div style={{ textAlign: "center", marginBottom: 20 }}>
        {token ? (
          <>
            <Link to="/" style={{ marginRight: 10, color: "#2196f3" }}>Home</Link> | 
            <Link to="/add" style={{ marginLeft: 10, color: "#4caf50" }}>Add Post</Link> |
            <button 
              onClick={handleLogout} 
              style={{ marginLeft: 10, padding: "6px 12px", backgroundColor: "#f44336", color: "white", border: "none", borderRadius: "5px", cursor: "pointer" }}
            >
              Logout
            </button>
          </>
        ) : (
          <Link to="/login" style={{ color: "#2196f3" }}>Login</Link>
        )}
      </div>

      <Routes>
        <Route path="/login" element={<Login setToken={setToken} />} />
        <Route path="/" element={<Home token={token} />} />
        <Route path="/add" element={<Add token={token} />} />
        <Route path="/edit/:id" element={<Edit token={token} />} />
      </Routes>
    </div>
  );
}

// ===================== Login Component =====================
function Login({ setToken }) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const nav = useNavigate();

  const submit = async (e) => {
    e.preventDefault();
    setError("");

    if (!username || !password) {
      setError("Username and password required");
      return;
    }

    try {
      const res = await axios.post(LOGIN_API, { username, password });
      const token = res.data.access_token;
      setToken(token);
      localStorage.setItem("token", token);
      nav("/");
    } catch (err) {
      setError(err.response?.data?.error || "Login failed");
    }
  };

  return (
    <form onSubmit={submit} style={{ display: "flex", flexDirection: "column", gap: "15px", maxWidth: 400, margin: "50px auto" }}>
      <h2>Login</h2>
      {error && <p style={{ color: "red", margin: 0 }}>{error}</p>}
      <input placeholder="Username" value={username} onChange={e => setUsername(e.target.value)} style={{ padding: "10px", borderRadius: "5px", border: "1px solid #ccc", fontSize: "16px" }} />
      <input type="password" placeholder="Password" value={password} onChange={e => setPassword(e.target.value)} style={{ padding: "10px", borderRadius: "5px", border: "1px solid #ccc", fontSize: "16px" }} />
      <button type="submit" style={{ padding: "10px", backgroundColor: "#2196f3", color: "white", border: "none", borderRadius: "5px", fontSize: "16px", cursor: "pointer" }}>
        Login
      </button>
    </form>
  );
}

// ===================== Home Component =====================
function Home({ token }) {
  const [posts, setPosts] = useState([]);
  const nav = useNavigate();

  useEffect(() => {
    const fetchPosts = async () => {
      try {
        const res = await axios.get(POSTS_API, {
          headers: token ? { Authorization: `Bearer ${token}` } : undefined
        });
        setPosts(res.data);
      } catch (err) {
        console.error(err);
      }
    };
    fetchPosts();
  }, [token]);

  const del = async (id) => {
    if (!token) {
      nav("/login");
      return;
    }
    if (window.confirm("Are you sure you want to delete this post?")) {
      await axios.delete(`${POSTS_API}/${id}`, { headers: { Authorization: `Bearer ${token}` } });
      setPosts(posts.filter(p => p.id !== id));
    }
  };

  return (
    <div>
      <h2>Posts</h2>
      {posts.length === 0 && <p>No posts found.</p>}
      <div style={{ display: "flex", flexDirection: "column", gap: "15px", marginTop: "15px" }}>
        {posts.map(p => (
          <div key={p.id} style={{ border: "1px solid #ddd", borderRadius: "10px", padding: "15px", boxShadow: "0 2px 5px rgba(0,0,0,0.1)" }}>
            <h3>{p.title}</h3>
            <p>{p.content}</p>
            <div style={{ display: "flex", gap: "10px" }}>
              <Link to={`/edit/${p.id}`} style={{ padding: "6px 12px", backgroundColor: "#2196f3", color: "white", textDecoration: "none", borderRadius: "5px", fontSize: "14px" }}>Edit</Link>
              <button onClick={() => del(p.id)} style={{ padding: "6px 12px", backgroundColor: "#f44336", color: "white", border: "none", borderRadius: "5px", cursor: "pointer", fontSize: "14px" }}>Delete</button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ===================== Add Component =====================
function Add({ token }) {
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [loading, setLoading] = useState(false);
  const nav = useNavigate();

  const submit = async (e) => {
    e.preventDefault();
    if (!token) {
      nav("/login");
      return;
    }

    setError(""); setSuccess("");
    if (!title.trim() || !content.trim()) {
      setError("Title and content cannot be empty.");
      return;
    }

    try {
      setLoading(true);
      await axios.post(POSTS_API, { title, content }, { headers: { Authorization: `Bearer ${token}` } });
      setSuccess("Post added successfully!");
      setTitle(""); setContent("");
      setTimeout(() => nav("/"), 1000);
    } catch (err) {
      setError(err.response?.data?.error || "Something went wrong.");
    } finally { setLoading(false); }
  };

  return (
    <form onSubmit={submit} style={{ display: "flex", flexDirection: "column", gap: "15px", maxWidth: 500, margin: "0 auto" }}>
      <h2>Add Post</h2>
      {error && <p style={{ color: "red", margin: 0 }}>{error}</p>}
      {success && <p style={{ color: "green", margin: 0 }}>{success}</p>}
      <input placeholder="Title" value={title} onChange={e => setTitle(e.target.value)} style={{ padding: "10px", borderRadius: "5px", border: "1px solid #ccc", fontSize: "16px" }} />
      <textarea placeholder="Content" value={content} onChange={e => setContent(e.target.value)} style={{ padding: "10px", borderRadius: "5px", border: "1px solid #ccc", fontSize: "16px", minHeight: "120px" }} />
      <button type="submit" disabled={loading} style={{ padding: "10px", backgroundColor: loading ? "#ccc" : "#4caf50", color: "white", border: "none", borderRadius: "5px", fontSize: "16px", cursor: loading ? "not-allowed" : "pointer" }}>
        {loading ? "Saving..." : "Add"}
      </button>
    </form>
  );
}

// ===================== Edit Component =====================
function Edit({ token }) {
  const { id } = useParams();
  const nav = useNavigate();
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    axios.get(`${POSTS_API}/${id}`).then(res => {
      setTitle(res.data.title);
      setContent(res.data.content);
    });
  }, [id]);

  const submit = async (e) => {
    e.preventDefault();
    if (!token) { nav("/login"); return; }

    setError(""); setSuccess("");
    if (!title.trim() || !content.trim()) {
      setError("Title and content cannot be empty."); return;
    }

    try {
      setLoading(true);
      await axios.put(`${POSTS_API}/${id}`, { title, content }, { headers: { Authorization: `Bearer ${token}` } });
      setSuccess("Post updated successfully!");
      setTimeout(() => nav("/"), 1000);
    } catch (err) {
      setError(err.response?.data?.error || "Something went wrong.");
    } finally { setLoading(false); }
  };

  return (
    <form onSubmit={submit} style={{ display: "flex", flexDirection: "column", gap: "15px", maxWidth: 500, margin: "0 auto" }}>
      <h2>Edit Post</h2>
      {error && <p style={{ color: "red", margin: 0 }}>{error}</p>}
      {success && <p style={{ color: "green", margin: 0 }}>{success}</p>}
      <input value={title} onChange={e => setTitle(e.target.value)} style={{ padding: "10px", borderRadius: "5px", border: "1px solid #ccc", fontSize: "16px" }} />
      <textarea value={content} onChange={e => setContent(e.target.value)} style={{ padding: "10px", borderRadius: "5px", border: "1px solid #ccc", fontSize: "16px", minHeight: "120px" }} />
      <button type="submit" disabled={loading} style={{ padding: "10px", backgroundColor: loading ? "#ccc" : "#4caf50", color: "white", border: "none", borderRadius: "5px", fontSize: "16px", cursor: loading ? "not-allowed" : "pointer" }}>
        {loading ? "Saving..." : "Save"}
      </button>
    </form>
  );
}
