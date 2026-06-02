import React, { useState } from "react";
import { Outlet, NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import "./DashboardLayout.css";

const icons = {
  dashboard: "⊞",
  complaints: "📋",
  services: "📬",
  staff: "👥",
  logout: "→",
  menu: "☰",
  close: "✕",
  gov: "🏛️",
};

export default function DashboardLayout() {
  const { user, logout, isAdmin } = useAuth();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const handleLogout = () => {
    logout();
    navigate("/");
  };

  const navItems = [
    { to: "/dashboard", label: "Dashboard", icon: icons.dashboard, end: true },
    { to: "/dashboard/complaints", label: "Complaints", icon: icons.complaints },
    { to: "/dashboard/service-requests", label: "Service Requests", icon: icons.services },
    ...(isAdmin ? [{ to: "/dashboard/staff", label: "Staff Management", icon: icons.staff }] : []),
  ];

  return (
    <div className="dashboard-shell">
      {/* Mobile overlay */}
      {sidebarOpen && <div className="sidebar-overlay" onClick={() => setSidebarOpen(false)} />}

      {/* Sidebar */}
      <aside className={`sidebar ${sidebarOpen ? "sidebar-open" : ""}`}>
        <div className="sidebar-brand">
          <span className="brand-icon">{icons.gov}</span>
          <div>
            <div className="brand-name">E-Gov Portal</div>
            <div className="brand-sub">Admin Console</div>
          </div>
        </div>

        <div className="sidebar-user">
          <div className="user-avatar">{user?.name?.charAt(0)}</div>
          <div className="user-info">
            <div className="user-name">{user?.name}</div>
            <div className="user-role">{user?.role === "admin" ? "Administrator" : "Staff"}</div>
          </div>
        </div>

        <nav className="sidebar-nav">
          <div className="nav-label">Navigation</div>
          {navItems.map((item) => (
            <NavLink key={item.to} to={item.to} end={item.end} className={({ isActive }) => `nav-item ${isActive ? "nav-item-active" : ""}`} onClick={() => setSidebarOpen(false)}>
              <span className="nav-icon">{item.icon}</span>
              <span>{item.label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="sidebar-footer">
          <button onClick={handleLogout} className="logout-btn">
            <span>{icons.logout}</span>
            <span>Sign Out</span>
          </button>
          <a href="/" className="public-link">← Public Portal</a>
        </div>
      </aside>

      {/* Main content */}
      <div className="dashboard-main">
        <header className="dashboard-topbar">
          <button className="menu-toggle" onClick={() => setSidebarOpen(!sidebarOpen)}>{icons.menu}</button>
          <div className="topbar-right">
            <div className="topbar-dept">{user?.department}</div>
            <div className="topbar-user-chip">
              <span className="user-avatar sm">{user?.name?.charAt(0)}</span>
              <span>{user?.name}</span>
            </div>
          </div>
        </header>

        <main className="dashboard-content">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
