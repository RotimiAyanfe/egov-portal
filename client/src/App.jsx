import React from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider, useAuth } from "./context/AuthContext";

import LandingPage from "./pages/LandingPage";
import SubmitComplaint from "./pages/SubmitComplaint";
import SubmitServiceRequest from "./pages/SubmitServiceRequest";
import TrackRequest from "./pages/TrackRequest";
import LoginPage from "./pages/LoginPage";
import RegisterPage from "./pages/RegisterPage";
import CitizenDashboard from "./pages/CitizenDashboard";
import DashboardLayout from "./components/DashboardLayout";
import Dashboard from "./pages/Dashboard";
import ComplaintsManager from "./pages/ComplaintsManager";
import ComplaintDetail from "./pages/ComplaintDetail";
import ServiceRequestsManager from "./pages/ServiceRequestsManager";
import StaffManager from "./pages/StaffManager";

import "./index.css";

const Spinner = () => (
  <div style={{ display: "flex", alignItems: "center", justifyContent: "center", height: "100vh" }}>
    <div className="spinner" style={{ width: 40, height: 40 }} />
  </div>
);

const AuthRoute = ({ children }) => {
  const { user, loading } = useAuth();
  if (loading) return <Spinner />;
  if (!user) return <Navigate to="/login" replace />;
  return children;
};

const CitizenRoute = ({ children }) => {
  const { user, loading } = useAuth();
  if (loading) return <Spinner />;
  if (!user) return <Navigate to="/login" replace />;
  if (user.role === "admin" || user.role === "staff") return <Navigate to="/dashboard" replace />;
  return children;
};

const StaffRoute = ({ children, adminOnly }) => {
  const { user, loading } = useAuth();
  if (loading) return <Spinner />;
  if (!user) return <Navigate to="/login" replace />;
  if (user.role === "citizen") return <Navigate to="/citizen-dashboard" replace />;
  if (adminOnly && user.role !== "admin") return <Navigate to="/dashboard" replace />;
  return children;
};

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<LoginPage/>} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/submit-complaint" element={<SubmitComplaint />} />
          <Route path="/submit-service-request" element={<SubmitServiceRequest />} />
          <Route path="/track" element={<TrackRequest />} />
          <Route path="/citizen-dashboard" element={<CitizenRoute><CitizenDashboard /></CitizenRoute>} />
          <Route path="/dashboard" element={<StaffRoute><DashboardLayout /></StaffRoute>}>
            <Route index element={<Dashboard />} />
            <Route path="complaints" element={<ComplaintsManager />} />
            <Route path="complaints/:id" element={<ComplaintDetail />} />
            <Route path="service-requests" element={<ServiceRequestsManager />} />
            <Route path="staff" element={<StaffRoute adminOnly><StaffManager /></StaffRoute>} />
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;