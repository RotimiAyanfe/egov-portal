import React, { useState, useEffect } from "react";
import axios from "axios";

const statusOpts = ["", "pending", "processing", "approved", "rejected"];

export default function ServiceRequestsManager() {
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState("");
  const [updating, setUpdating] = useState(null);

  const fetchRequests = async () => {
    setLoading(true);
    try {
      const params = statusFilter ? { status: statusFilter } : {};
      const res = await axios.get("/api/service-requests", { params });
      setRequests(res.data);
    } finally { setLoading(false); }
  };

  useEffect(() => { fetchRequests(); }, [statusFilter]);

  const handleStatusChange = async (id, status) => {
    setUpdating(id);
    try {
      const res = await axios.patch(`/api/service-requests/${id}/status`, { status });
      setRequests((prev) => prev.map((r) => r.id === id || r._id === id ? { ...r, ...res.data } : r));
    } finally { setUpdating(null); }
  };

  return (
    <div>
      <div className="page-header flex-between">
        <div>
          <h1 className="page-title">Service Requests</h1>
          <p className="page-subtitle">{requests.length} request{requests.length !== 1 ? "s" : ""}</p>
        </div>
      </div>

      <div className="card mb-2">
        <div style={{ display: "flex", gap: "0.75rem", alignItems: "flex-end" }}>
          <div style={{ width: 200 }}>
            <label>Filter by Status</label>
            <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
              {statusOpts.map((s) => <option key={s} value={s}>{s || "All Statuses"}</option>)}
            </select>
          </div>
          <button className="btn btn-ghost btn-sm" onClick={() => setStatusFilter("")}>Clear</button>
        </div>
      </div>

      <div className="table-wrapper">
        {loading ? (
          <div style={{ padding: "3rem", textAlign: "center" }}>
            <div className="spinner" style={{ width: 32, height: 32, margin: "0 auto" }} />
          </div>
        ) : requests.length === 0 ? (
          <div style={{ padding: "3rem", textAlign: "center", color: "var(--text-muted)" }}>
            No service requests found
          </div>
        ) : (
          <table>
            <thead>
              <tr>
                <th>ID</th>
                <th>Service</th>
                <th>Category</th>
                <th>Applicant</th>
                <th>Status</th>
                <th>Est. Completion</th>
                <th>Submitted</th>
                <th>Update Status</th>
              </tr>
            </thead>
            <tbody>
              {requests.map((r) => (
                <tr key={r.id || r._id}>
                  <td>
                    <span style={{ fontFamily: "var(--font-display)", fontSize: "0.8rem", color: "var(--teal)" }}>
                      {(r.requestId || r.id || r._id).toString().slice(0, 16)}
                    </span>
                  </td>
                  <td>
                    <div style={{ fontWeight: 600, fontSize: "0.88rem" }}>{r.service}</div>
                    <div style={{ fontSize: "0.75rem", color: "var(--text-muted)", fontFamily: "var(--font-display)" }}>
                      {r.trackingId}
                    </div>
                  </td>
                  <td><span style={{ fontSize: "0.82rem" }}>{r.category}</span></td>
                  <td>
                    <div style={{ fontSize: "0.88rem" }}>{r.citizenName}</div>
                    <div style={{ fontSize: "0.78rem", color: "var(--text-muted)" }}>{r.citizenEmail}</div>
                  </td>
                  <td><span className={"badge badge-" + r.status}>{r.status}</span></td>
                  <td>
                    <span style={{ fontSize: "0.82rem", color: "var(--text-muted)" }}>
                      {r.estimatedCompletion ? new Date(r.estimatedCompletion).toLocaleDateString() : "TBD"}
                    </span>
                  </td>
                  <td>
                    <span style={{ fontSize: "0.82rem", color: "var(--text-muted)" }}>
                      {new Date(r.createdAt).toLocaleDateString()}
                    </span>
                  </td>
                  <td>
                    <select
                      value={r.status}
                      onChange={(e) => handleStatusChange(r.id || r._id, e.target.value)}
                      disabled={updating === (r.id || r._id)}
                      style={{ width: 130, fontSize: "0.82rem", padding: "0.35rem 0.6rem" }}
                    >
                      {statusOpts.filter(Boolean).map((s) => (
                        <option key={s} value={s}>{s}</option>
                      ))}
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}