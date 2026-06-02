import React, { useState, useEffect } from "react";
import axios from "axios";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from "recharts";
import { useAuth } from "../context/AuthContext";
import "./Dashboard.css";

const COLORS = ["#00C9A7", "#F5B731", "#38BDF8", "#E84A5F", "#A78BFA", "#34D399"];

const StatCard = ({ icon, label, value, sub, color }) => (
  <div className="stat-card-dash" style={{ "--accent": color }}>
    <div className="stat-icon">{icon}</div>
    <div className="stat-content">
      <div className="stat-value">{value}</div>
      <div className="stat-label-dash">{label}</div>
      {sub && <div className="stat-sub">{sub}</div>}
    </div>
    <div className="stat-glow" />
  </div>
);

export default function Dashboard() {
  const { user, isAdmin } = useAuth();
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    axios.get("/api/dashboard/stats").then((r) => { setStats(r.data); setLoading(false); });
  }, []);

  if (loading) return <div style={{ display: "flex", justifyContent: "center", padding: "4rem" }}><div className="spinner" style={{ width: 36, height: 36 }} /></div>;

  const byCatData = Object.entries(stats.byCategory || {}).map(([name, value]) => ({ name, value }));

  return (
    <div className="dashboard-page">
      <div className="page-header">
        <div>
          <h1 className="page-title">Welcome back, {user?.name?.split(" ")[0]} 👋</h1>
          <p className="page-subtitle">{new Date().toLocaleDateString("en-NG", { weekday: "long", year: "numeric", month: "long", day: "numeric" })}</p>
        </div>
      </div>

      {/* Stat Cards */}
      <div className="stats-row">
        <StatCard icon="📋" label="Total Complaints" value={stats.complaints.total} sub={`${stats.complaints.open} open`} color="var(--sky)" />
        <StatCard icon="🔴" label="Critical" value={stats.complaints.critical} sub="Need immediate action" color="var(--red)" />
        <StatCard icon="⚙️" label="In Progress" value={stats.complaints.inProgress} sub="Being handled" color="var(--gold)" />
        <StatCard icon="✅" label="Resolved" value={stats.complaints.resolved} sub="Successfully closed" color="var(--teal)" />
      </div>

      <div className="stats-row" style={{ marginTop: "1rem" }}>
        <StatCard icon="📬" label="Service Requests" value={stats.serviceRequests.total} color="var(--sky)" />
        <StatCard icon="⏳" label="Pending" value={stats.serviceRequests.pending} color="var(--text-muted)" />
        <StatCard icon="🔄" label="Processing" value={stats.serviceRequests.processing} color="var(--gold)" />
        <StatCard icon="✔️" label="Approved" value={stats.serviceRequests.approved} color="var(--teal)" />
      </div>

      {/* Charts */}
      <div className="charts-row">
        {/* Monthly trend */}
        <div className="chart-card">
          <div className="chart-header">
            <div>
              <div className="chart-title">Monthly Complaints</div>
              <div className="chart-subtitle">Last 6 months</div>
            </div>
          </div>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={stats.monthlyTrend} barSize={28}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
              <XAxis dataKey="month" axisLine={false} tickLine={false} tick={{ fill: "#8BA4C4", fontSize: 12 }} />
              <YAxis axisLine={false} tickLine={false} tick={{ fill: "#8BA4C4", fontSize: 12 }} />
              <Tooltip contentStyle={{ background: "#152F50", border: "1px solid rgba(0,201,167,0.2)", borderRadius: 8, color: "#E8F0FE" }} cursor={{ fill: "rgba(0,201,167,0.05)" }} />
              <Bar dataKey="count" fill="#00C9A7" radius={[4, 4, 0, 0]} name="Complaints" />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* By Category */}
        <div className="chart-card">
          <div className="chart-header">
            <div>
              <div className="chart-title">By Category</div>
              <div className="chart-subtitle">Distribution of complaints</div>
            </div>
          </div>
          <div className="pie-container">
            <ResponsiveContainer width="100%" height={200}>
              <PieChart>
                <Pie data={byCatData} cx="50%" cy="50%" innerRadius={55} outerRadius={85} paddingAngle={3} dataKey="value">
                  {byCatData.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                </Pie>
                <Tooltip contentStyle={{ background: "#152F50", border: "1px solid rgba(0,201,167,0.2)", borderRadius: 8, color: "#E8F0FE" }} />
              </PieChart>
            </ResponsiveContainer>
            <div className="pie-legend">
              {byCatData.map((d, i) => (
                <div key={i} className="legend-item">
                  <span className="legend-dot" style={{ background: COLORS[i % COLORS.length] }} />
                  <span className="legend-name">{d.name}</span>
                  <span className="legend-count">{d.value}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Status Summary */}
      <div className="status-summary">
        <div className="chart-card">
          <div className="chart-title" style={{ marginBottom: "1rem" }}>Complaint Status Overview</div>
          <div className="status-bars">
            {[
              { label: "Open", value: stats.complaints.open, total: stats.complaints.total, color: "var(--sky)" },
              { label: "In Progress", value: stats.complaints.inProgress, total: stats.complaints.total, color: "var(--gold)" },
              { label: "Resolved", value: stats.complaints.resolved, total: stats.complaints.total, color: "var(--teal)" },
            ].map((s) => (
              <div key={s.label} className="status-bar-row">
                <span className="sb-label">{s.label}</span>
                <div className="sb-track">
                  <div className="sb-fill" style={{ width: `${stats.complaints.total ? (s.value / stats.complaints.total) * 100 : 0}%`, background: s.color }} />
                </div>
                <span className="sb-count">{s.value}</span>
              </div>
            ))}
          </div>
        </div>

        {isAdmin && (
          <div className="chart-card">
            <div className="chart-title" style={{ marginBottom: "1rem" }}>Staff Members</div>
            {stats.staff.map((s) => (
              <div key={s.id} className="staff-row">
                <div className="user-avatar">{s.name.charAt(0)}</div>
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: "0.88rem", fontWeight: 600 }}>{s.name}</div>
                  <div style={{ fontSize: "0.78rem", color: "var(--text-muted)" }}>{s.department}</div>
                </div>
                <span className="badge badge-open" style={{ fontSize: "0.7rem" }}>Active</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
