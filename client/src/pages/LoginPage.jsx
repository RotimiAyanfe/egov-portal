import React, { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import "./LoginPage.css";

export default function LoginPage() {
  const [tab, setTab] = useState("citizen"); // citizen | staff
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleLogin = async () => {
    setError(""); setLoading(true);
    try {
      const user = await login(email, password);
      if (user.role === "citizen") navigate("/citizen-dashboard");
      else navigate("/dashboard");
    } catch (e) {
      setError("Invalid email or password. Please try again.");
    } finally { setLoading(false); }
  };

  const fillDemo = (e, p) => { setEmail(e); setPassword(p); };

  return (
    <div className="login-page">
      <div className="login-bg" />

      <div className="login-card">
        <div className="login-logo">🏛️</div>
        <h1 className="login-title">Sign In</h1>

        {/* Tabs */}
        <div className="login-tabs">
          <button className={`login-tab ${tab === "citizen" ? "active" : ""}`} onClick={() => { setTab("citizen"); setEmail(""); setPassword(""); setError(""); }}>👤 Citizen</button>
          <button className={`login-tab ${tab === "staff" ? "active" : ""}`} onClick={() => { setTab("staff"); setEmail(""); setPassword(""); setError(""); }}>🏛️ Government Staff</button>
        </div>

        <p className="login-subtitle">{tab === "citizen" ? "Sign in to track your complaints and service requests" : "Sign in to access the government admin console"}</p>

        {error && <div className="alert alert-error">{error}</div>}

        <div className="form-group">
          <label>Email Address</label>
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder={tab === "citizen" ? "your@email.com" : "yourname@gov.ng"} onKeyDown={(e) => e.key === "Enter" && handleLogin()} />
        </div>
        <div className="form-group">
          <label>Password</label>
          <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" onKeyDown={(e) => e.key === "Enter" && handleLogin()} />
        </div>

        <button className="btn btn-primary btn-lg" style={{ width: "100%" }} onClick={handleLogin} disabled={loading}>
          {loading ? <><span className="spinner" />Signing in...</> : "Sign In →"}
        </button>

        {tab === "citizen" && (
          <div style={{ textAlign: "center", marginTop: "1rem", fontSize: "0.88rem", color: "var(--text-muted)" }}>
            Don't have an account?{" "}
            <Link to="/register" style={{ color: "var(--teal)" }}>Register free →</Link>
          </div>
        )}

        {/* Demo Credentials - Staff only*/}
        {tab === "staff" && (
          <div className="demo-credentials">
          <div className="demo-title">Demo Credentials</div>
          <div className="demo-row">
              <div className="demo-item" onClick={() => fillDemo("admin@gov.ng", "admin123")}>
                <div className="demo-role">Administrator</div>
                <div className="demo-email">admin@gov.ng</div>
                <div className="demo-pass">admin123</div>
              </div>
              <div className="demo-item" onClick={() => fillDemo("amaka@gov.ng", "staff123")}>
                <div className="demo-role">Staff</div>
                <div className="demo-email">amaka@gov.ng</div>
                <div className="demo-pass">staff123</div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
