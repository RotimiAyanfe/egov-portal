import React from "react";
import { Link } from "react-router-dom";
import "./LandingPage.css";

const services = [
  { icon: "🛣️", title: "Roads & Infrastructure", desc: "Report potholes, damaged bridges, broken traffic signs" },
  { icon: "💧", title: "Water & Sanitation", desc: "Report water supply issues, sewage problems" },
  { icon: "🗑️", title: "Waste Management", desc: "Report uncollected refuse, illegal dumping sites" },
  { icon: "💡", title: "Electricity & Lighting", desc: "Report power outages, broken street lights" },
  { icon: "🏥", title: "Health Services", desc: "Report issues at public hospitals and clinics" },
  { icon: "🏫", title: "Education", desc: "Report school infrastructure and service issues" },
];

const serviceRequests = [
  { icon: "📄", title: "Birth Certificate", time: "14 days" },
  { icon: "🏢", title: "Business Registration", time: "21 days" },
  { icon: "🪪", title: "National ID Renewal", time: "30 days" },
  { icon: "🏗️", title: "Building Permit", time: "45 days" },
];

const steps = [
  { n: "01", title: "Submit Your Request", desc: "Fill out the form with details about your complaint or service request" },
  { n: "02", title: "Get a Tracking ID", desc: "Receive a unique tracking number to monitor your request status" },
  { n: "03", title: "Government Reviews", desc: "Our team reviews and assigns your request to the appropriate department" },
  { n: "04", title: "Resolution & Update", desc: "Get notified when your issue is resolved or request is processed" },
];

export default function LandingPage() {
  return (
    <div className="landing">
      {/* Header */}
      <header className="landing-header">
        <div className="header-inner">
          <div className="header-logo">
            <span className="logo-icon">🏛️</span>
            <div>
              <div className="logo-title">E-Gov Portal</div>
              <div className="logo-sub">Citizens First</div>
            </div>
          </div>
          <nav className="header-nav">
            <Link to="/track" className="nav-link">Track Request</Link>
            <Link to="/submit-complaint" className="btn btn-secondary btn-sm">File Complaint</Link>
            <Link to="/login" className="btn btn-primary btn-sm">Staff Login</Link>
          </nav>
        </div>
      </header>

      {/* Hero */}
      <section className="hero">
        <div className="hero-bg-pattern" />
        <div className="hero-content">
          <div className="hero-badge">🇳🇬 Government of Lagos State</div>
          <h1 className="hero-title">Your Voice Matters.<br /><span className="hero-accent">We're Listening.</span></h1>
          <p className="hero-subtitle">Report complaints, request government services, and track the status of your submissions — all in one place.</p>
          <div className="hero-actions">
            <Link to="/submit-complaint" className="btn btn-primary btn-lg">📋 File a Complaint</Link>
            <Link to="/submit-service-request" className="btn btn-secondary btn-lg">📬 Request a Service</Link>
          </div>
          <div className="hero-track">
            <Link to="/track" className="track-link">Already submitted? Track your request →</Link>
          </div>
        </div>
        <div className="hero-stats">
          <div className="stat-card"><div className="stat-num">12,840</div><div className="stat-label">Complaints Resolved</div></div>
          <div className="stat-card"><div className="stat-num">3,210</div><div className="stat-label">Services Processed</div></div>
          <div className="stat-card"><div className="stat-num">94%</div><div className="stat-label">Satisfaction Rate</div></div>
        </div>
      </section>

      {/* Complaint Categories */}
      <section className="section">
        <div className="section-label">File a Complaint</div>
        <h2 className="section-title">What issue are you facing?</h2>
        <p className="section-subtitle">Select a category to report your problem and we'll route it to the right department</p>
        <div className="services-grid">
          {services.map((s) => (
            <Link to="/submit-complaint" key={s.title} className="service-card">
              <div className="service-icon">{s.icon}</div>
              <div className="service-name">{s.title}</div>
              <div className="service-desc">{s.desc}</div>
              <div className="service-arrow">→</div>
            </Link>
          ))}
        </div>
      </section>

      {/* Service Requests */}
      <section className="section section-alt">
        <div className="section-label">Government Services</div>
        <h2 className="section-title">Request Official Documents</h2>
        <p className="section-subtitle">Apply for government services online — no queues, no hassle</p>
        <div className="services-grid-4">
          {serviceRequests.map((s) => (
            <Link to="/submit-service-request" key={s.title} className="srq-card">
              <div className="srq-icon">{s.icon}</div>
              <div className="srq-title">{s.title}</div>
              <div className="srq-time">⏱ {s.time}</div>
            </Link>
          ))}
        </div>
      </section>

      {/* How it works */}
      <section className="section">
        <div className="section-label">Process</div>
        <h2 className="section-title">How It Works</h2>
        <div className="steps-grid">
          {steps.map((step, i) => (
            <div key={i} className="step-card">
              <div className="step-num">{step.n}</div>
              <h3 className="step-title">{step.title}</h3>
              <p className="step-desc">{step.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* CTA */}
      <section className="cta-section">
        <h2>Ready to make your voice heard?</h2>
        <p>Join thousands of citizens who've used this platform to improve their community</p>
        <div className="cta-actions">
          <Link to="/submit-complaint" className="btn btn-primary btn-lg">Get Started →</Link>
          <Link to="/track" className="btn btn-secondary btn-lg">Track Existing Request</Link>
        </div>
      </section>

      {/* Footer */}
      <footer className="landing-footer">
        <div className="footer-inner">
          <div className="footer-logo">🏛️ E-Gov Portal — Lagos State</div>
          <div className="footer-links">
            <a href="#">Privacy Policy</a>
            <a href="#">Terms of Use</a>
            <a href="#">Contact Us</a>
            <Link to="/login">Staff Login</Link>
          </div>
          <div className="footer-copy">© 2024 Lagos State Government. All rights reserved.</div>
        </div>
      </footer>
    </div>
  );
}
