import React, { useState, useEffect } from "react";
import { Link, useSearchParams } from "react-router-dom";
import axios from "axios";
import "./PublicForm.css";
import "./TrackRequest.css";

const statusSteps = {
  complaint: ["open", "in-progress", "resolved"],
  service: ["pending", "processing", "approved"],
};

const statusLabel = {
  open: "Open",
  "in-progress": "In Progress",
  resolved: "Resolved",
  closed: "Closed",
  pending: "Pending",
  processing: "Processing",
  approved: "Approved",
  rejected: "Rejected"
};

export default function TrackRequest() {
  const [searchParams] = useSearchParams();
  const [trackingId, setTrackingId] = useState(searchParams.get("id") || "");
  const [type, setType] = useState(searchParams.get("type") || "complaint");
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (searchParams.get("id")) handleSearch();
  }, []);

  const handleSearch = async () => {
    if (!trackingId.trim()) { setError("Please enter a tracking ID"); return; }
    setError(""); setResult(null); setLoading(true);
    try {
      const endpoint = type === "complaint"
        ? `/api/complaints/track/${trackingId.trim()}`
        : `/api/service-requests/track/${trackingId.trim()}`;
      const res = await axios.get(endpoint);
      setResult({ ...res.data, type });
    } catch (e) {
      setError("No record found with this tracking ID. Please check and try again.");
    } finally {
      setLoading(false);
    }
  };

  const steps = result ? statusSteps[result.type] : [];
  const currentStep = result ? steps.indexOf(result.status) : -1;

  return (
    <div className="public-page">
      <div className="public-header">
        <Link to="/" className="back-link">← Back to Portal</Link>
        <div className="public-brand">🏛️ E-Gov Portal</div>
      </div>

      <div className="public-container" style={{ maxWidth: 680 }}>
        <div className="form-hero">
          <div className="form-hero-icon">🔍</div>
          <div>
            <h1>Track Your Request</h1>
            <p>Enter your tracking ID to check the status of your complaint or service request.</p>
          </div>
        </div>

        <div className="track-search-box">
          <div className="type-toggle">
            <button
              className={`toggle-btn ${type === "complaint" ? "active" : ""}`}
              onClick={() => setType("complaint")}
            >
              📋 Complaint
            </button>
            <button
              className={`toggle-btn ${type === "service" ? "active" : ""}`}
              onClick={() => setType("service")}
            >
              📬 Service Request
            </button>
          </div>
          <div className="search-row">
            <input
              value={trackingId}
              onChange={(e) => setTrackingId(e.target.value)}
              placeholder="Enter tracking ID (e.g. TRK-XXXXXXXX)"
              onKeyDown={(e) => e.key === "Enter" && handleSearch()}
            />
            <button className="btn btn-primary" onClick={handleSearch} disabled={loading}>
              {loading ? <span className="spinner" /> : "Search"}
            </button>
          </div>
          {error && <div className="alert alert-error" style={{ marginTop: "1rem" }}>{error}</div>}
        </div>

        {result && (
          <div className="track-result">
            {/* Header */}
            <div className="result-header">
              <div>
                <div className="result-id">{result.complaintId || result.requestId || result.id}</div>
                <div className="result-title">{result.title || result.service}</div>
              </div>
              <span className={`badge badge-${result.status}`}>
                {statusLabel[result.status]}
              </span>
            </div>

            {/* Progress Steps */}
            <div className="progress-steps">
              {steps.map((step, i) => (
                <div
                  key={step}
                  className={`progress-step ${i <= currentStep ? "done" : ""} ${i === currentStep ? "current" : ""}`}
                >
                  <div className="step-dot">
                    {i < currentStep ? "✓" : i + 1}
                  </div>
                  <div className="step-text">{statusLabel[step]}</div>
                  {i < steps.length - 1 && <div className="step-line" />}
                </div>
              ))}
            </div>

            {/* Details */}
            <div className="result-details">
              <div className="detail-row">
                <span className="detail-key">Category</span>
                <span className="detail-val">{result.category}</span>
              </div>
              {result.priority && (
                <div className="detail-row">
                  <span className="detail-key">Priority</span>
                  <span className={`badge badge-${result.priority}`}>{result.priority}</span>
                </div>
              )}
              {result.location && (
                <div className="detail-row">
                  <span className="detail-key">Location</span>
                  <span className="detail-val">{result.location}</span>
                </div>
              )}
              {result.assignedToName && (
                <div className="detail-row">
                  <span className="detail-key">Assigned To</span>
                  <span className="detail-val">{result.assignedToName}</span>
                </div>
              )}
              <div className="detail-row">
                <span className="detail-key">Submitted</span>
                <span className="detail-val">
                  {new Date(result.createdAt).toLocaleDateString("en-NG", {
                    day: "numeric", month: "long", year: "numeric"
                  })}
                </span>
              </div>
              <div className="detail-row">
                <span className="detail-key">Last Updated</span>
                <span className="detail-val">
                  {new Date(result.updatedAt).toLocaleDateString("en-NG", {
                    day: "numeric", month: "long", year: "numeric"
                  })}
                </span>
              </div>
              {result.resolvedAt && (
                <div className="detail-row">
                  <span className="detail-key">Resolved</span>
                  <span className="detail-val" style={{ color: "var(--green)" }}>
                    {new Date(result.resolvedAt).toLocaleDateString("en-NG", {
                      day: "numeric", month: "long", year: "numeric"
                    })}
                  </span>
                </div>
              )}
              {result.estimatedCompletion && (
                <div className="detail-row">
                  <span className="detail-key">Est. Completion</span>
                  <span className="detail-val">
                    {new Date(result.estimatedCompletion).toLocaleDateString("en-NG", {
                      day: "numeric", month: "long", year: "numeric"
                    })}
                  </span>
                </div>
              )}
            </div>

            {/* Description */}
            {result.description && (
              <div className="result-description">
                <div className="detail-key" style={{ marginBottom: "0.5rem" }}>
                  Description
                </div>
                <p>{result.description}</p>
              </div>
            )}

            {/* Attachments */}
            {result.attachments?.length > 0 && (
              <div className="result-attachments">
                <div className="detail-key">Attachments</div>
                <div className="attachments-list">
                  {result.attachments.map((a, i) => (
                    <a
                      key={i}
                      href={"http://localhost:5000" + a.url}
                      target="_blank"
                      rel="noreferrer"
                      className="attachment-link"
                    >
                      📎 {a.originalName}
                    </a>
                  ))}
                </div>
              </div>
            )}

            {/* Comments */}
            {result.comments?.length > 0 && (
              <div className="result-comments">
                <div className="comments-title">Activity Timeline</div>
                {result.comments.map((c) => (
                  <div key={c.id} className="comment-item">
                    <div className="comment-meta">
                      <span className="comment-author">{c.author}</span>
                      <span className="comment-time">
                        {new Date(c.timestamp).toLocaleString()}
                      </span>
                    </div>
                    <div className="comment-text">{c.text}</div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}