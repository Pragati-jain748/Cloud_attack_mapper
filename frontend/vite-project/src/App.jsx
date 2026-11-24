import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import LandingPage from './pages/LandingPage';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import RiskFindings from './pages/RiskFindings';
import AttackPath from './pages/AttackPath';
import ResourceExplorer from './pages/ResourceExplorer';
import Alerts from './pages/Alerts';
import FindingDetail from './pages/FindingDetail';
import SecurityScan from './pages/SecurityScan';
import RiskAnalysis from './pages/RiskAnalysis';
import Reports from './pages/Reports';
import Profile from './pages/Profile';

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/login" element={<Login />} />
        
        <Route path="/dashboard" element={<Layout />}>
          <Route index element={<Dashboard />} />
          <Route path="risks" element={<RiskFindings />} />
          <Route path="findings/:id" element={<FindingDetail />} />
          <Route path="attack-paths" element={<AttackPath />} />
          <Route path="resources" element={<ResourceExplorer />} />
          <Route path="alerts" element={<Alerts />} />
          <Route path="scan" element={<SecurityScan />} />
          <Route path="analysis" element={<RiskAnalysis />} />
          <Route path="reports" element={<Reports />} />
          <Route path="profile" element={<Profile />} />
        </Route>
        
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
