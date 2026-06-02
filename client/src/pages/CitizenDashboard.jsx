import React, { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import axios from "axios";
import { useAuth } from "../context/AuthContext";
import NotificationBell from "../components/NotificationBell";
import "./CitizenDashboard.css";

const statusLabel = { open: "Open", "in-progress": "In Progress", resolved: "Resolved", closed: "Closed", pending: "Pending", processing: "Processing", approved: "Approved", rejected: "Rejected" };

const TimeAgo = ({ date }) => {
  const diff = Date.now() - new Date(date);
  const days = Math.floor(diff / 86400000);
  const hours = Math.floor(diff / 3600000);
  if (days > 30) return <span>{new Date(date).toLocaleDateString()}</span>;
  if (days > 0) return <span>{days}d ago</span>;
  if (hours > 0) return <span>{hours}h ago</span>;
  return <span>Just now</span>;
};

export default function CitizenDashboard() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [complaints, setComplaints] = useState([]);
  const [serviceReqs, setServiceReqs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("complaints");

  useEffect(() => {
    Promise.all([
      axios.get("/api/complaints/my"),
      axios.get("/api/service-requests/my"),
    ]).then(([cmp, srq]) => {
      setComplaints(cmp.data);
      setServiceReqs(srq.data);
    }).finally(() => setLoading(false));
  }, []);

  const handleLogout = () => { logout(); navigate("/"); };

  const stats = {
    totalComplaints: complaints.length,
    openComplaints: complaints.filter((c) => c.status === "open").length,
    resolvedComplaints: complaints.filter((c) => c.status === "resolved").length,
    totalServices: serviceReqs.length,
    pendingServices: serviceReqs.filter((r) => r.status === "pending" || r.status === "processing").length,
    approvedServices: serviceReqs.filter((r) => r.status === "approved").length,
  };

  return (
    <div className="citizen-shell">
      {/* Header */}
      <header className="citizen-header">
        <div className="citizen-header-inner">
          <Link to="/" className="citizen-brand">🏛️ E-Gov Portal</Link>
          <div className="citizen-header-right">
            <NotificationBell />
            <div className="citizen-user">
              <div className="user-avatar">{user?.name?.charAt(0)}</div>
              <span className="citizen-name">{user?.name}</span>
            </div>
            <button className="btn btn-ghost btn-sm" onClick={handleLogout}>Sign Out</button>
          </div>
        </div>
      </header>

      <div className="citizen-body">
        {/* Welcome banner */}
        <div className="citizen-welcome">
          <div>
            <h1 className="citizen-welcome-title">Welcome back, {user?.name?.split(" ")[0]} 👋</h1>
            <p className="citizen-welcome-sub">Track your complaints and service requests below</p>
          </div>
          <div className="citizen-quick-actions">
            <Link to="/submit-complaint" className="btn btn-primary">📋 New Complaint</Link>
            <Link to="/submit-service-request" className="btn btn-secondary">📬 Request Service</Link>
          </div>
        </div>

        {/* Stats */}
        <div className="citizen-stats">
          <div className="cstat"><div className="cstat-num">{stats.totalComplaints}</div><div className="cstat-label">Total Complaints</div></div>
          <div className="cstat"><div className="cstat-num">{stats.openComplaints}</div><div className="cstat-label">Open</div></div>
          <div className="cstat"><div className="cstat-num">{stats.resolvedComplaints}</div><div className="cstat-label">Resolved</div></div>
          <div className="cstat"><div className="cstat-num">{stats.totalServices}</div><div className="cstat-label">Service Requests</div></div>
          <div className="cstat"><div className="cstat-num">{stats.pendingServices}</div><div className="cstat-label">Pending</div></div>
          <div className="cstat"><div className="cstat-num">{stats.approvedServices}</div><div className="cstat-label">Approved</div></div>
        </div>

        {/* Tabs */}
        <div className="citizen-tabs">
          <button className={`ctab ${activeTab === "complaints" ? "active" : ""}`} onClick={() => setActiveTab("complaints")}>📋 My Complaints ({complaints.length})</button>
          <button className={`ctab ${activeTab === "services" ? "active" : ""}`} onClick={() => setActiveTab("services")}>📬 My Service Requests ({serviceReqs.length})</button>
        </div>

        {/* Content */}
        {loading ? (
          <div style={{ textAlign: "center", padding: "3rem" }}><div className="spinner" style={{ width: 36, height: 36, margin: "0 auto" }} /></div>
        ) : activeTab === "complaints" ? (
          <div className="history-list">
            {complaints.length === 0 ? (
              <div className="empty-state">
                <div className="empty-icon">📋</div>
                <div className="empty-title">No complaints yet</div>
                <Link to="/submit-complaint" className="btn btn-primary mt-2">File Your First Complaint</Link>
              </div>
            ) : complaints.map((c) => (
              <div key={c.id || c._id} className="history-card">
                <div className="history-card-top">
                  <div className="history-id">{c.complaintId || c.id}</div>
                  <div style={{ display: "flex", gap: "0.4rem", alignItems: "center" }}>
                    <span className={`badge badge-${c.priority}`}>{c.priority}</span>
                    <span className={`badge badge-${c.status}`}>{statusLabel[c.status]}</span>
                  </div>
                </div>
                <div className="history-title">{c.title}</div>
                <div className="history-meta">
                  <span>📁 {c.category}</span>
                  {c.location && <span>📍 {c.location}</span>}
                  <span className="history-time"><TimeAgo date={c.createdAt} /></span>
                </div>
                {c.assignedToName && <div className="history-assigned">Assigned to: {c.assignedToName}</div>}
                {c.comments?.length > 0 && (
                  <div className="history-latest-comment">
                    <span className="comment-dot" />
                    <span>Latest: "{c.comments[c.comments.length - 1]?.text?.slice(0, 80)}..."</span>
                  </div>
                )}
                <div className="history-footer">
                  <Link to={`/track?id=${c.trackingId}`} className="btn btn-secondary btn-sm">Track Status →</Link>
                  {c.attachments?.length > 0 && <span style={{ fontSize: "0.78rem", color: "var(--text-muted)" }}>📎 {c.attachments.length} attachment{c.attachments.length !== 1 ? "s" : ""}</span>}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="history-list">
            {serviceReqs.length === 0 ? (
              <div className="empty-state">
                <div className="empty-icon">📬</div>
                <div className="empty-title">No service requests yet</div>
                <Link to="/submit-service-request" className="btn btn-primary mt-2">Request a Service</Link>
              </div>
            ) : serviceReqs.map((r) => (
              <div key={r.id || r._id} className="history-card">
                <div className="history-card-top">
                  <div className="history-id">{r.requestId || r.id}</div>
                  <span className={`badge badge-${r.status}`}>{statusLabel[r.status]}</span>
                </div>
                <div className="history-title">{r.service}</div>
                <div className="history-meta">
                  <span>📁 {r.category}</span>
                  <span>⏱ Est: {r.estimatedCompletion ? new Date(r.estimatedCompletion).toLocaleDateString() : "TBD"}</span>
                  <span className="history-time"><TimeAgo date={r.createdAt} /></span>
                </div>
                {r.attachments?.length > 0 && <div style={{ fontSize: "0.78rem", color: "var(--text-muted)" }}>📎 {r.attachments.length} document{r.attachments.length !== 1 ? "s" : ""} uploaded</div>}
                <div className="history-footer">
                  <Link to={`/track?id=${r.trackingId}&type=service`} className="btn btn-secondary btn-sm">Track Status →</Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
