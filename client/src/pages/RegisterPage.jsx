import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import axios from "axios";
import { useAuth } from "../context/AuthContext";
import "./LoginPage.css";

export default function RegisterPage() {
  const [form, setForm] = useState({ name: "", email: "", password: "", confirm: "", phone: "", address: "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  const update = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  const handleRegister = async () => {
    setError("");
    if (!form.name || !form.email || !form.password) return setError("Please fill in all required fields.");
    if (form.password.length < 6) return setError("Password must be at least 6 characters.");
    if (form.password !== form.confirm) return setError("Passwords do not match.");
    setLoading(true);
    try {
      const res = await axios.post("/api/auth/register", { name: form.name, email: form.email, password: form.password, phone: form.phone, address: form.address });
      localStorage.setItem("egov_token", res.data.token);
      axios.defaults.headers.common["Authorization"] = `Bearer ${res.data.token}`;
      navigate("/citizen-dashboard");
    } catch (e) {
      setError(e.response?.data?.error || "Registration failed. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-page">
      <div className="login-bg" />
      <Link to="/" className="login-home-link">← Back to Portal</Link>

      <div className="login-card" style={{ maxWidth: 480 }}>
        <div className="login-logo">🏛️</div>
        <h1 className="login-title">Create Account</h1>
        <p className="login-subtitle">Register as a citizen to track your complaints and service requests</p>

        {error && <div className="alert alert-error">{error}</div>}

        <div className="form-row">
          <div className="form-group">
            <label>Full Name *</label>
            <input value={form.name} onChange={(e) => update("name", e.target.value)} placeholder="Your full name" />
          </div>
          <div className="form-group">
            <label>Phone Number</label>
            <input value={form.phone} onChange={(e) => update("phone", e.target.value)} placeholder="+234-800-000-0000" />
          </div>
        </div>

        <div className="form-group">
          <label>Email Address *</label>
          <input type="email" value={form.email} onChange={(e) => update("email", e.target.value)} placeholder="your@email.com" />
        </div>

        <div className="form-group">
          <label>Home Address</label>
          <input value={form.address} onChange={(e) => update("address", e.target.value)} placeholder="Your residential address" />
        </div>

        <div className="form-row">
          <div className="form-group">
            <label>Password *</label>
            <input type="password" value={form.password} onChange={(e) => update("password", e.target.value)} placeholder="Min. 6 characters" />
          </div>
          <div className="form-group">
            <label>Confirm Password *</label>
            <input type="password" value={form.confirm} onChange={(e) => update("confirm", e.target.value)} placeholder="Repeat password" onKeyDown={(e) => e.key === "Enter" && handleRegister()} />
          </div>
        </div>

        <button className="btn btn-primary btn-lg" style={{ width: "100%" }} onClick={handleRegister} disabled={loading}>
          {loading ? <><span className="spinner" />Creating account...</> : "Create Account →"}
        </button>

        <div style={{ textAlign: "center", marginTop: "1.2rem", fontSize: "0.88rem", color: "var(--text-muted)" }}>
          Already have an account?{" "}
          <Link to="/login" style={{ color: "var(--teal)" }}>Sign in</Link>
        </div>

        <div style={{ textAlign: "center", marginTop: "0.5rem", fontSize: "0.82rem", color: "var(--text-muted)" }}>
          Government staff?{" "}
          <Link to="/login" style={{ color: "var(--gold)" }}>Staff login →</Link>
        </div>
      </div>
    </div>
  );
}
