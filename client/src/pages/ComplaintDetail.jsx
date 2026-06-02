import React, { useState, useEffect } from "react";
import { useParams, Link } from "react-router-dom";
import axios from "axios";
import { useAuth } from "../context/AuthContext";
import "./ComplaintDetail.css";

const statusOptions = ["open", "in-progress", "resolved", "closed"];

export default function ComplaintDetail() {
  const { id } = useParams();
  const { isAdmin } = useAuth();
  const [complaint, setComplaint] = useState(null);
  const [staff, setStaff] = useState([]);
  const [loading, setLoading] = useState(true);
  const [comment, setComment] = useState("");
  const [saving, setSaving] = useState(false);
  const [statusSaving, setStatusSaving] = useState(false);
  const [assignSaving, setAssignSaving] = useState(false);

  useEffect(() => {
    Promise.all([
      axios.get(`/api/complaints/${id}`),
      isAdmin ? axios.get("/api/staff") : Promise.resolve({ data: [] }),
    ]).then(([cmpRes, staffRes]) => {
      setComplaint(cmpRes.data);
      setStaff(staffRes.data);
    }).finally(() => setLoading(false));
  }, [id, isAdmin]);

  const handleStatusChange = async (status) => {
    setStatusSaving(true);
    try {
      const res = await axios.patch(`/api/complaints/${id}/status`, { status });
      setComplaint((c) => ({ ...c, ...res.data }));
    } finally { setStatusSaving(false); }
  };

  const handleAssign = async (staffId) => {
    setAssignSaving(true);
    try {
      const res = await axios.patch(`/api/complaints/${id}/assign`, { staffId });
      setComplaint((c) => ({ ...c, ...res.data }));
    } finally { setAssignSaving(false); }
  };

  const handleAddComment = async () => {
    if (!comment.trim()) return;
    setSaving(true);
    try {
      const res = await axios.post(`/api/complaints/${id}/comments`, { text: comment });
      setComplaint((c) => ({ ...c, comments: [...c.comments, res.data] }));
      setComment("");
    } finally { setSaving(false); }
  };

  if (loading) return <div style={{ padding: "4rem", textAlign: "center" }}><div className="spinner" style={{ width: 36, height: 36, margin: "0 auto" }} /></div>;
  if (!complaint) return <div>Complaint not found</div>;

  return (
    <div className="detail-page">
      <div className="detail-breadcrumb">
        <Link to="/dashboard/complaints">← Complaints</Link>
        <span>/</span>
        <span>{complaint.id}</span>
      </div>

      <div className="detail-layout">
        {/* Main content */}
        <div className="detail-main">
          <div className="card">
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: "1rem", marginBottom: "1.5rem" }}>
              <div>
                <div className="detail-id">{complaint.id}</div>
                <h2 style={{ fontSize: "1.3rem", marginBottom: "0.4rem" }}>{complaint.title}</h2>
                <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
                  <span className={`badge badge-${complaint.status}`}>{complaint.status}</span>
                  <span className={`badge badge-${complaint.priority}`}>{complaint.priority}</span>
                </div>
              </div>
            </div>

            <div className="divider" />
            <div style={{ marginBottom: "1.5rem" }}>
              <label style={{ marginBottom: "0.5rem" }}>Description</label>
              <p style={{ color: "var(--text-secondary)", lineHeight: 1.8, fontSize: "0.95rem" }}>{complaint.description}</p>
            </div>

            {complaint.location && (
              <div className="info-chip"><span>📍</span><span>{complaint.location}</span></div>
            )}
          </div>

          {/* Comments */}
          <div className="card mt-2">
            <h3 style={{ marginBottom: "1.2rem" }}>Activity & Comments</h3>
            {complaint.comments.length === 0 ? (
              <div style={{ color: "var(--text-muted)", fontSize: "0.9rem", marginBottom: "1.5rem" }}>No comments yet.</div>
            ) : (
              <div className="comments-list">
                {complaint.comments.map((c) => (
                  <div key={c.id} className="comment-card">
                    <div className="comment-head">
                      <div className="user-avatar sm">{c.author.charAt(0)}</div>
                      <div>
                        <span className="comment-author">{c.author}</span>
                        <span className={`badge badge-${c.role === "admin" ? "resolved" : "in-progress"}`} style={{ marginLeft: "0.5rem", fontSize: "0.7rem" }}>{c.role}</span>
                      </div>
                      <span style={{ marginLeft: "auto", fontSize: "0.78rem", color: "var(--text-muted)" }}>{new Date(c.timestamp).toLocaleString()}</span>
                    </div>
                    <p className="comment-body">{c.text}</p>
                  </div>
                ))}
              </div>
            )}
            <div className="add-comment">
              <textarea value={comment} onChange={(e) => setComment(e.target.value)} placeholder="Add a comment or update..." rows={3} />
              <div style={{ display: "flex", justifyContent: "flex-end", marginTop: "0.75rem" }}>
                <button className="btn btn-primary" onClick={handleAddComment} disabled={saving || !comment.trim()}>
                  {saving ? <span className="spinner" /> : "Post Comment"}
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Sidebar */}
        <div className="detail-sidebar">
          {/* Status control */}
          <div className="card">
            <h3 style={{ marginBottom: "1rem" }}>Update Status</h3>
            <div className="status-btn-group">
              {statusOptions.map((s) => (
                <button key={s} className={`status-btn ${complaint.status === s ? "active" : ""}`} onClick={() => handleStatusChange(s)} disabled={statusSaving}>
                  <span className={`badge badge-${s}`}>{s}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Assignment */}
          {isAdmin && (
            <div className="card mt-2">
              <h3 style={{ marginBottom: "0.75rem" }}>Assign to Staff</h3>
              <select value={complaint.assignedTo || ""} onChange={(e) => handleAssign(e.target.value)} disabled={assignSaving}>
                <option value="">Unassigned</option>
                {staff.map((s) => <option key={s.id} value={s.id}>{s.name} ({s.department})</option>)}
              </select>
              {complaint.assignedToName && <div style={{ fontSize: "0.82rem", color: "var(--teal)", marginTop: "0.5rem" }}>Currently: {complaint.assignedToName}</div>}
            </div>
          )}

          {/* Citizen Info */}
          <div className="card mt-2">
            <h3 style={{ marginBottom: "1rem" }}>Citizen Information</h3>
            <div className="info-list">
              <div className="info-row"><span>👤</span><span>{complaint.citizenName}</span></div>
              <div className="info-row"><span>✉️</span><span>{complaint.citizenEmail}</span></div>
              {complaint.citizenPhone && <div className="info-row"><span>📞</span><span>{complaint.citizenPhone}</span></div>}
            </div>
          </div>

          {/* Meta */}
          <div className="card mt-2">
            <h3 style={{ marginBottom: "1rem" }}>Details</h3>
            <div className="info-list">
              <div className="info-row-key"><span>Category</span><span>{complaint.category}</span></div>
              <div className="info-row-key"><span>Tracking ID</span><span style={{ color: "var(--teal)", fontSize: "0.82rem" }}>{complaint.trackingId}</span></div>
              <div className="info-row-key"><span>Submitted</span><span>{new Date(complaint.submittedAt).toLocaleDateString()}</span></div>
              <div className="info-row-key"><span>Updated</span><span>{new Date(complaint.updatedAt).toLocaleDateString()}</span></div>
              {complaint.resolvedAt && <div className="info-row-key"><span>Resolved</span><span style={{ color: "var(--green)" }}>{new Date(complaint.resolvedAt).toLocaleDateString()}</span></div>}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
