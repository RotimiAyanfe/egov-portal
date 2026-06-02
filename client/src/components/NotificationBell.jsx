import React, { useState, useEffect, useRef } from "react";
import axios from "axios";
import "./NotificationBell.css";

const typeIcon = { complaint_update: "📋", service_update: "📬", assignment: "👤", comment: "💬", general: "🔔" };

export default function NotificationBell() {
  const [notifs, setNotifs] = useState([]);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const ref = useRef();

  const unread = notifs.filter((n) => !n.isRead).length;

  const fetchNotifs = async () => {
    setLoading(true);
    try {
      const res = await axios.get("/api/notifications");
      setNotifs(res.data);
    } catch { } finally { setLoading(false); }
  };

  useEffect(() => {
    fetchNotifs();
    const interval = setInterval(fetchNotifs, 30000); // poll every 30s
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    const handler = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  const markAllRead = async () => {
    await axios.patch("/api/notifications/read-all");
    setNotifs((n) => n.map((x) => ({ ...x, isRead: true })));
  };

  const markRead = async (id) => {
    await axios.patch(`/api/notifications/${id}/read`);
    setNotifs((n) => n.map((x) => x.id === id || x._id === id ? { ...x, isRead: true } : x));
  };

  const timeAgo = (date) => {
    const diff = Date.now() - new Date(date);
    const m = Math.floor(diff / 60000);
    const h = Math.floor(diff / 3600000);
    const d = Math.floor(diff / 86400000);
    if (d > 0) return `${d}d ago`;
    if (h > 0) return `${h}h ago`;
    if (m > 0) return `${m}m ago`;
    return "Just now";
  };

  return (
    <div className="notif-bell" ref={ref}>
      <button className="bell-btn" onClick={() => setOpen(!open)}>
        🔔
        {unread > 0 && <span className="bell-badge">{unread > 9 ? "9+" : unread}</span>}
      </button>

      {open && (
        <div className="notif-dropdown">
          <div className="notif-header">
            <span className="notif-title">Notifications</span>
            {unread > 0 && <button className="mark-all-btn" onClick={markAllRead}>Mark all read</button>}
          </div>

          <div className="notif-list">
            {loading && notifs.length === 0 ? (
              <div className="notif-empty"><div className="spinner" /></div>
            ) : notifs.length === 0 ? (
              <div className="notif-empty">No notifications yet</div>
            ) : notifs.map((n) => {
              const id = n.id || n._id;
              return (
                <div key={id} className={`notif-item ${!n.isRead ? "unread" : ""}`} onClick={() => markRead(id)}>
                  <div className="notif-icon">{typeIcon[n.type] || "🔔"}</div>
                  <div className="notif-content">
                    <div className="notif-item-title">{n.title}</div>
                    <div className="notif-message">{n.message}</div>
                    <div className="notif-time">{timeAgo(n.createdAt)}</div>
                  </div>
                  {!n.isRead && <div className="unread-dot" />}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
