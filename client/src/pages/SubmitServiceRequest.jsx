import React, { useState } from "react";
import { Link } from "react-router-dom";
import axios from "axios";
import { useAuth } from "../context/AuthContext";
import "./PublicForm.css";

const serviceOptions = {
  "Civil Registry": ["Birth Certificate", "Death Certificate", "Marriage Certificate", "Divorce Certificate"],
  "Business & Commerce": ["Business Registration", "Trade License", "Tax Clearance Certificate"],
  "Identity Documents": ["National ID Renewal", "Address Verification Letter"],
  "Construction & Land": ["Building Permit", "Land Use Certificate", "Environmental Impact Assessment"],
  "Health & Safety": ["Food Handler's Permit", "Premises Health Inspection"],
};

const FileUploadZone = ({ files, setFiles }) => {
  const [dragging, setDragging] = useState(false);
  const handleFiles = (f) => { const v = Array.from(f).filter((x) => x.size <= 10485760); setFiles((p) => [...p, ...v].slice(0, 5)); };
  const formatSize = (b) => b < 1048576 ? `${(b/1024).toFixed(1)}KB` : `${(b/1048576).toFixed(1)}MB`;
  return (
    <div className="upload-zone-wrapper">
      <div className={`upload-zone ${dragging ? "dragging" : ""}`}
        onDragOver={(e) => { e.preventDefault(); setDragging(true); }} onDragLeave={() => setDragging(false)}
        onDrop={(e) => { e.preventDefault(); setDragging(false); handleFiles(e.dataTransfer.files); }}
        onClick={() => document.getElementById("srq-file-input").click()}>
        <div className="upload-icon">📎</div>
        <div className="upload-text">Drop supporting documents here or <span className="upload-link">browse</span></div>
        <div className="upload-hint">IDs, proof of address, forms — Max 10MB each, up to 5 files</div>
        <input id="srq-file-input" type="file" multiple accept="image/*,.pdf,.doc,.docx" style={{ display: "none" }} onChange={(e) => handleFiles(e.target.files)} />
      </div>
      {files.length > 0 && (
        <div className="file-list">
          {files.map((f, i) => (
            <div key={i} className="file-item">
              <span className="file-icon">{f.type.startsWith("image/") ? "🖼️" : "📄"}</span>
              <span className="file-name">{f.name}</span>
              <span className="file-size">{formatSize(f.size)}</span>
              <button className="file-remove" onClick={(e) => { e.stopPropagation(); setFiles((p) => p.filter((_,j) => j!==i)); }}>✕</button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default function SubmitServiceRequest() {
  const { user } = useAuth();
  const [form, setForm] = useState({
    category: "", service: "", description: "",
    citizenName: user?.name || "", citizenEmail: user?.email || "",
    citizenPhone: user?.phone || "",
  });
  const [files, setFiles] = useState([]);
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(null);
  const [error, setError] = useState("");

  const update = (k, v) => setForm((f) => ({ ...f, [k]: v, ...(k==="category" ? { service:"" } : {}) }));

  const handleSubmit = async () => {
    setError("");
    if (!form.service || !form.citizenName || !form.citizenEmail) { setError("Please fill in all required fields."); return; }
    setLoading(true);
    try {
      const formData = new FormData();
      Object.entries(form).forEach(([k, v]) => formData.append(k, v));
      if (user?.id) formData.append("citizenId", user.id);
      files.forEach((f) => formData.append("attachments", f));
      const res = await axios.post("/api/service-requests", formData, { headers: { "Content-Type": "multipart/form-data" } });
      setSuccess(res.data);
    } catch(e) { setError(e.response?.data?.error || "Submission failed. Please try again."); }
    finally { setLoading(false); }
  };

  if (success) return (
    <div className="public-page">
      <div className="public-container">
        <div className="success-container">
          <div className="success-icon">📬</div>
          <h2>Service Request Submitted!</h2>
          <p>Your application has been received. Expected processing: 14–30 business days.</p>
          <div className="tracking-box">
            <div className="tracking-label">Your Tracking ID</div>
            <div className="tracking-id">{success.trackingId}</div>
            <div className="tracking-hint">Check status anytime using this ID</div>
          </div>
          {user && <div className="alert alert-info" style={{ marginTop: "1rem" }}>This request is also saved to your account dashboard.</div>}
          <div className="success-actions">
            <Link to={`/track?id=${success.trackingId}&type=service`} className="btn btn-primary">Track My Request</Link>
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
          <div className="form-hero-icon">📬</div>
          <div>
            <h1>Request a Service</h1>
            <p>Apply for official government documents and services online. Track your application status in real-time.</p>
            {user && <p style={{ marginTop: "0.3rem", fontSize: "0.82rem", color: "var(--teal)" }}>✓ Signed in as {user.name}</p>}
          </div>
        </div>

        {error && <div className="alert alert-error">{error}</div>}

        <div className="form-sections">
          <div className="form-section">
            <div className="form-section-title">Service Selection</div>
            <div className="form-row">
              <div className="form-group">
                <label>Service Category *</label>
                <select value={form.category} onChange={(e) => update("category", e.target.value)}>
                  <option value="">Select category</option>
                  {Object.keys(serviceOptions).map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label>Service Type *</label>
                <select value={form.service} onChange={(e) => update("service", e.target.value)} disabled={!form.category}>
                  <option value="">Select service</option>
                  {form.category && serviceOptions[form.category]?.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
            </div>
            <div className="form-group">
              <label>Additional Details</label>
              <textarea value={form.description} onChange={(e) => update("description", e.target.value)} placeholder="Any additional information relevant to your request..." rows={4} />
            </div>
          </div>

          <div className="form-section">
            <div className="form-section-title">Supporting Documents</div>
            <p className="privacy-note" style={{ marginBottom: "1rem" }}>Upload required documents such as your ID, proof of address, or application forms to speed up processing.</p>
            <FileUploadZone files={files} setFiles={setFiles} />
          </div>

          <div className="form-section">
            <div className="form-section-title">Applicant Information</div>
            <div className="form-row">
              <div className="form-group">
                <label>Full Name *</label>
                <input value={form.citizenName} onChange={(e) => update("citizenName", e.target.value)} placeholder="Your legal full name" />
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
            <p className="privacy-note">🔒 Your information is protected under the Data Protection Act.</p>
          </div>
        </div>

        <div className="form-submit-row">
          <Link to={user ? "/citizen-dashboard" : "/"} className="btn btn-ghost">Cancel</Link>
          <button className="btn btn-primary btn-lg" onClick={handleSubmit} disabled={loading}>
            {loading ? <><span className="spinner" />Submitting...</> : `📤 Submit Application${files.length > 0 ? ` + ${files.length} doc${files.length>1?"s":""}` : ""}`}
          </button>
        </div>
      </div>
    </div>
  );
}
