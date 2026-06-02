import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import axios from "axios";
import { useAuth } from "../context/AuthContext";

const statusOpts = ["", "open", "in-progress", "resolved", "closed"];
const priorityOpts = ["", "critical", "high", "medium", "low"];
const categories = ["", "Roads & Infrastructure", "Water & Sanitation", "Waste Management", "Electricity & Lighting", "Health Services", "Education", "Public Safety", "Environment", "Other"];

export default function ComplaintsManager() {
  const { isAdmin } = useAuth();
  const [complaints, setComplaints] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({ status: "", category: "", priority: "", search: "" });

  const fetchComplaints = async () => {
    setLoading(true);
    try {
      const params = Object.fromEntries(Object.entries(filters).filter(([, v]) => v));
      const res = await axios.get("/api/complaints", { params });
      setComplaints(res.data);
    } catch (e) {
      console.error("Failed to fetch complaints:", e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchComplaints(); }, [filters]);

  const updateFilter = (k, v) => setFilters((f) => ({ ...f, [k]: v }));

  return (
    <div>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "1.5rem" }}>
        <div>
          <h1 style={{ fontSize: "1.6rem", fontWeight: 700, color: "var(--text-primary)" }}>Complaints</h1>
          <p style={{ color: "var(--text-muted)", fontSize: "0.9rem" }}>{complaints.length} complaint{complaints.length !== 1 ? "s" : ""} found</p>
        </div>
      </div>

      <div className="card mb-2">
        <div style={{ display: "flex", gap: "0.75rem", flexWrap: "wrap", alignItems: "flex-end" }}>
          <div style={{ flex: "1 1 200px" }}>
            <label>Search</label>
            <input value={filters.search} onChange={(e) => updateFilter("search", e.target.value)} placeholder="Search by title or ID..." />
          </div>
          <div style={{ flex: "0 1 150px" }}>
            <label>Status</label>
            <select value={filters.status} onChange={(e) => updateFilter("status", e.target.value)}>
              {statusOpts.map((s) => <option key={s} value={s}>{s || "All Statuses"}</option>)}
            </select>
          </div>
          <div style={{ flex: "0 1 150px" }}>
            <label>Priority</label>
            <select value={filters.priority} onChange={(e) => updateFilter("priority", e.target.value)}>
              {priorityOpts.map((p) => <option key={p} value={p}>{p || "All Priorities"}</option>)}
            </select>
          </div>
          <div style={{ flex: "0 1 200px" }}>
            <label>Category</label>
            <select value={filters.category} onChange={(e) => updateFilter("category", e.target.value)}>
              {categories.map((c) => <option key={c} value={c}>{c || "All Categories"}</option>)}
            </select>
          </div>
          <button className="btn btn-ghost btn-sm" onClick={() => setFilters({ status: "", category: "", priority: "", search: "" })}>Clear</button>
        </div>
      </div>

      <div className="table-wrapper">
        {loading ? (
          <div style={{ padding: "3rem", textAlign: "center" }}>
            <div className="spinner" style={{ width: 32, height: 32, margin: "0 auto" }} />
          </div>
        ) : complaints.length === 0 ? (
          <div style={{ padding: "3rem", textAlign: "center", color: "var(--text-muted)" }}>
            No complaints found
          </div>
        ) : (
          <table>
            <thead>
              <tr>
                <th>ID</th>
                <th>Title</th>
                <th>Category</th>
                <th>Priority</th>
                <th>Status</th>
                <th>Assigned</th>
                <th>Submitted</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {complaints.map((c) => (
                <tr key={c._id || c.id}>
                  <td>
                    <span style={{ fontFamily: "var(--font-display)", fontSize: "0.78rem", color: "var(--teal)" }}>
                      {(c.complaintId || c.id || c._id).toString().slice(0, 14)}
                    </span>
                  </td>
                  <td>
                    <div style={{ fontWeight: 600, fontSize: "0.88rem" }}>{c.title}</div>
                    <div style={{ fontSize: "0.78rem", color: "var(--text-muted)" }}>{c.citizenName}</div>
                  </td>
                  <td style={{ fontSize: "0.82rem" }}>{c.category}</td>
                  <td><span className={"badge badge-" + c.priority}>{c.priority}</span></td>
                  <td><span className={"badge badge-" + c.status}>{c.status}</span></td>
                  <td style={{ fontSize: "0.82rem", color: c.assignedToName ? "var(--text-primary)" : "var(--text-muted)" }}>
                    {c.assignedToName || "—"}
                  </td>
                  <td style={{ fontSize: "0.82rem", color: "var(--text-muted)" }}>
                    {new Date(c.createdAt).toLocaleDateString()}
                  </td>
                  <td>
                    <Link to={"/dashboard/complaints/" + (c._id || c.id)} className="btn btn-secondary btn-sm">
                      View
                    </Link>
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