import React, { useState } from "react";
import { Link } from "react-router-dom";
import axios from "axios";
import { useAuth } from "../context/AuthContext";
import "./PublicForm.css";

const categories = ["Roads & Infrastructure", "Water & Sanitation", "Waste Management", "Electricity & Lighting", "Health Services", "Education", "Public Safety", "Environment", "Other"];
const priorities = [
  { value: "low", label: "Low — Minor inconvenience" },
  { value: "medium", label: "Medium — Needs attention soon" },
  { value: "high", label: "High — Urgent issue" },
  { value: "critical", label: "Critical — Immediate danger" },
];

const FileUploadZone = ({ files, setFiles }) => {
  const [dragging, setDragging] = useState(false);

  const handleFiles = (newFiles) => {
    const valid = Array.from(newFiles).filter((f) => f.size <= 10 * 1024 * 1024);
    setFiles((prev) => {
      const all = [...prev, ...valid];
      return all.slice(0, 5); // max 5
    });
  };

  const removeFile = (i) => setFiles((prev) => prev.filter((_, idx) => idx !== i));

  const formatSize = (bytes) => {
    if (bytes < 1024) return `${bytes}B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)}KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)}MB`;
  };

  const getIcon = (type) => {
    if (type.startsWith("image/")) return "🖼️";
    if (type === "application/pdf") return "📄";
    return "📎";
  };

  return (
    <div className="upload-zone-wrapper">
      <div className={`upload-zone ${dragging ? "dragging" : ""}`}
        onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => { e.preventDefault(); setDragging(false); handleFiles(e.dataTransfer.files); }}
        onClick={() => document.getElementById("file-input").click()}
      >
        <div className="upload-icon">📎</div>
        <div className="upload-text">Drop files here or <span className="upload-link">browse</span></div>
        <div className="upload-hint">Images, PDFs, Documents — Max 10MB each, up to 5 files</div>
        <input id="file-input" type="file" multiple accept="image/*,.pdf,.doc,.docx" style={{ display: "none" }} onChange={(e) => handleFiles(e.target.files)} />
      </div>
      {files.length > 0 && (
        <div className="file-list">
          {files.map((f, i) => (
            <div key={i} className="file-item">
              <span className="file-icon">{getIcon(f.type)}</span>
              <span className="file-name">{f.name}</span>
              <span className="file-size">{formatSize(f.size)}</span>
              <button className="file-remove" onClick={(e) => { e.stopPropagation(); removeFile(i); }}>✕</button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default function SubmitComplaint() {
  const { user } = useAuth();
  const [form, setForm] = useState({
    title: "", description: "", category: "", priority: "medium",
    citizenName: user?.name || "", citizenEmail: user?.email || "",
    citizenPhone: user?.phone || "", location: "",
  });
  const [files, setFiles] = useState([]);
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(null);
  const [error, setError] = useState("");

  const update = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  const handleSubmit = async () => {
    setError("");
    if (!form.title || !form.description || !form.category || !form.citizenName || !form.citizenEmail) {
      setError("Please fill in all required fields."); return;
    }
    setLoading(true);
    try {
      const formData = new FormData();
      Object.entries(form).forEach(([k, v]) => formData.append(k, v));
      if (user?.id) formData.append("citizenId", user.id);
      files.forEach((f) => formData.append("attachments", f));

      const res = await axios.post("/api/complaints", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      setSuccess(res.data);
    } catch (e) {
      setError(e.response?.data?.error || "Submission failed. Please try again.");
    } finally { setLoading(false); }
  };

  if (success) return (
    <div className="public-page">
      <div className="public-container">
        <div className="success-container">
          <div className="success-icon">✅</div>
          <h2>Complaint Submitted Successfully!</h2>
          <p>Your complaint has been received and will be reviewed by the relevant department.</p>
          <div className="tracking-box">
            <div className="tracking-label">Your Tracking ID</div>
            <div className="tracking-id">{success.trackingId}</div>
            <div className="tracking-hint">Save this — you'll need it to check your complaint status</div>
          </div>
          {user && <div className="alert alert-info" style={{ marginTop: "1rem" }}>This complaint is also saved to your account dashboard.</div>}
          <div className="success-actions">
            <Link to={`/track?id=${success.trackingId}`} className="btn btn-primary">Track My Complaint</Link>
            {user ? <Link to="/citizen-dashboard" className="btn btn-secondary">My Dashboard</Link> : <Link to="/" className="btn btn-secondary">Back to Home</Link>}
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <div className="public-page">
      <div className="public-header">
        <Link to={user ? "/citizen-dashboard" : "/"} className="back-link">← Back</Link>
        <div className="public-brand">🏛️ E-Gov Portal</div>
      </div>
      <div className="public-container">
        <div className="form-hero">
          <div className="form-hero-icon">📋</div>
          <div>
            <h1>File a Complaint</h1>
            <p>Report infrastructure issues, service failures, or public safety concerns to the appropriate department.</p>
            {user && <p style={{ marginTop: "0.3rem", fontSize: "0.82rem", color: "var(--teal)" }}>✓ Signed in as {user.name} — this complaint will be linked to your account</p>}
          </div>
        </div>

        {error && <div className="alert alert-error">{error}</div>}

        <div className="form-sections">
          <div className="form-section">
            <div className="form-section-title">Complaint Details</div>
            <div className="form-group">
              <label>Complaint Title *</label>
              <input value={form.title} onChange={(e) => update("title", e.target.value)} placeholder="Brief description of the issue" />
            </div>
            <div className="form-row">
              <div className="form-group">
                <label>Category *</label>
                <select value={form.category} onChange={(e) => update("category", e.target.value)}>
                  <option value="">Select category</option>
                  {categories.map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label>Priority Level *</label>
                <select value={form.priority} onChange={(e) => update("priority", e.target.value)}>
                  {priorities.map((p) => <option key={p.value} value={p.value}>{p.label}</option>)}
                </select>
              </div>
            </div>
            <div className="form-group">
              <label>Detailed Description *</label>
              <textarea value={form.description} onChange={(e) => update("description", e.target.value)} placeholder="Describe the issue in detail — what happened, when it started, how many people are affected..." rows={5} />
            </div>
            <div className="form-group">
              <label>Location / Address</label>
              <input value={form.location} onChange={(e) => update("location", e.target.value)} placeholder="Street address, landmark, or area" />
            </div>
          </div>

          {/* File Upload */}
          <div className="form-section">
            <div className="form-section-title">Evidence & Attachments</div>
            <p className="privacy-note" style={{ marginBottom: "1rem" }}>Upload photos, videos, or documents as evidence. This strengthens your complaint and helps faster resolution.</p>
            <FileUploadZone files={files} setFiles={setFiles} />
          </div>

          {/* Contact Info */}
          <div className="form-section">
            <div className="form-section-title">Your Contact Information</div>
            <div className="form-row">
              <div className="form-group">
                <label>Full Name *</label>
                <input value={form.citizenName} onChange={(e) => update("citizenName", e.target.value)} placeholder="Your full name" />
              </div>
              <div className="form-group">
                <label>Email Address *</label>
                <input type="email" value={form.citizenEmail} onChange={(e) => update("citizenEmail", e.target.value)} placeholder="your@email.com" />
              </div>
            </div>
            <div className="form-group">
              <label>Phone Number</label>
              <input value={form.citizenPhone} onChange={(e) => update("citizenPhone", e.target.value)} placeholder="+234-800-000-0000" />
            </div>
            <p className="privacy-note">🔒 Your contact information is kept confidential and only used to communicate about your complaint.</p>
          </div>
        </div>

        <div className="form-submit-row">
          <Link to={user ? "/citizen-dashboard" : "/"} className="btn btn-ghost">Cancel</Link>
          <button className="btn btn-primary btn-lg" onClick={handleSubmit} disabled={loading}>
            {loading ? <><span className="spinner" />Submitting...</> : `📤 Submit Complaint${files.length > 0 ? ` + ${files.length} file${files.length > 1 ? "s" : ""}` : ""}`}
          </button>
        </div>
      </div>
    </div>
  );
}
