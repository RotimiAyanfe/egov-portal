import React, { useState, useEffect } from "react";
import axios from "axios";

const departments = [
  "Roads & Infrastructure",
  "Water & Sanitation", 
  "Waste Management",
  "Electricity & Lighting",
  "Health Services",
  "Education",
  "Public Safety",
  "General"
];

export default function StaffManager() {
  const [staff, setStaff] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ name: "", email: "", password: "", department: "" });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    axios.get("/api/staff").then((res) => {
      setStaff(res.data);
      setLoading(false);
    });
  }, []);

  const update = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  const handleAdd = async () => {
    setError("");
    if (!form.name || !form.email || !form.password) {
      setError("Please fill in all required fields.");
      return;
    }
    setSaving(true);
    try {
      const res = await axios.post("/api/staff", form);
      setStaff((s) => [res.data, ...s]);
      setForm({ name: "", email: "", password: "", department: "" });
      setShowForm(false);
      setSuccess("Staff member added successfully.");
      setTimeout(() => setSuccess(""), 3000);
    } catch (e) {
      setError(e.response?.data?.error || "Failed to add staff member.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      <div className="page-header flex-between">
        <div>
          <h1 className="page-title">Staff Management</h1>
          <p className="page-subtitle">{staff.length} staff member{staff.length !== 1 ? "s" : ""}</p>
        </div>
        <button className="btn btn-primary" onClick={() => setShowForm(!showForm)}>
          {showForm ? "Cancel" : "+ Add Staff"}
        </button>
      </div>

      {success && <div className="alert alert-success">{success}</div>}

      {showForm && (
        <div className="card mb-2">
          <h3 style={{ marginBottom: "1.2rem" }}>Add New Staff Member</h3>
          {error && <div className="alert alert-error">{error}</div>}
          <div className="form-row">
            <div className="form-group">
              <label>Full Name *</label>
              <input value={form.name} onChange={(e) => update("name", e.target.value)} placeholder="Staff full name" />
            </div>
            <div className="form-group">
              <label>Email *</label>
              <input type="email" value={form.email} onChange={(e) => update("email", e.target.value)} placeholder="staff@gov.ng" />
            </div>
          </div>
          <div className="form-row">
            <div className="form-group">
              <label>Password *</label>
              <input type="password" value={form.password} onChange={(e) => update("password", e.target.value)} placeholder="Temporary password" />
            </div>
            <div className="form-group">
              <label>Department</label>
              <select value={form.department} onChange={(e) => update("department", e.target.value)}>
                <option value="">Select department</option>
                {departments.map((d) => (
                  <option key={d} value={d}>{d}</option>
                ))}
              </select>
            </div>
          </div>
          <div style={{ display: "flex", justifyContent: "flex-end", gap: "0.75rem" }}>
            <button className="btn btn-ghost" onClick={() => setShowForm(false)}>Cancel</button>
            <button className="btn btn-primary" onClick={handleAdd} disabled={saving}>
              {saving ? <span className="spinner" /> : "Add Staff Member"}
            </button>
          </div>
        </div>
      )}

      <div className="table-wrapper">
        {loading ? (
          <div style={{ padding: "3rem", textAlign: "center" }}>
            <div className="spinner" style={{ width: 32, height: 32, margin: "0 auto" }} />
          </div>
        ) : staff.length === 0 ? (
          <div style={{ padding: "3rem", textAlign: "center", color: "var(--text-muted)" }}>
            No staff members found
          </div>
        ) : (
          <table>
            <thead>
              <tr>
                <th>Staff Member</th>
                <th>Email</th>
                <th>Department</th>
                <th>Role</th>
                <th>Joined</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {staff.map((s) => (
                <tr key={s.id || s._id}>
                  <td>
                    <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
                      <div className="user-avatar">{s.name.charAt(0)}</div>
                      <span style={{ fontWeight: 600 }}>{s.name}</span>
                    </div>
                  </td>
                  <td><span style={{ fontSize: "0.88rem", color: "var(--text-secondary)" }}>{s.email}</span></td>
                  <td><span style={{ fontSize: "0.88rem" }}>{s.department || "General"}</span></td>
                  <td><span className="badge badge-in-progress" style={{ fontSize: "0.75rem" }}>Staff</span></td>
                  <td><span style={{ fontSize: "0.82rem", color: "var(--text-muted)" }}>{new Date(s.createdAt).toLocaleDateString()}</span></td>
                  <td><span className="badge badge-resolved" style={{ fontSize: "0.75rem" }}>Active</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}