import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { useLayoutEffect } from 'react';
import useAuthStore from './store/authStore';
import Header from './components/Layout/Header';
import BottomNav from './components/Layout/BottomNav';
import Splash from './pages/Splash';
import Onboarding from './pages/Onboarding';
import Auth from './pages/Auth';
import Dashboard from './pages/Dashboard';
import AdminDashboard from './pages/AdminDashboard';
import ContractorDashboard from './pages/ContractorDashboard';
import MapView from './pages/MapView';
import ReportIssue from './pages/ReportIssue';
import MyComplaints from './pages/MyComplaints';
import ComplaintDetail from './pages/ComplaintDetail';
import Profile from './pages/Profile';
import Notifications from './pages/Notifications';
import EditProfile from './pages/EditProfile';
import SettingsDetail from './pages/SettingsDetail';
import Transparency from './pages/Transparency';
import './App.css';

export default function App() {
  const { loadUser, user } = useAuthStore();

  useLayoutEffect(() => {
    loadUser();
  }, [loadUser]);

  const HomeDashboard = () => {
    if (!user) return <Navigate to="/auth" replace />;
    if (user.role === 'admin') return <AdminDashboard />;
    if (user.role === 'contractor') return <ContractorDashboard />;
    return <Dashboard />;
  };

  return (
    <BrowserRouter>
      <div className="app-container">
        <Header />
        <main className="app-content">
          <Routes>
            <Route path="/" element={<Splash />} />
            <Route path="/splash" element={<Splash />} />
            <Route path="/onboarding" element={<Onboarding />} />
            <Route path="/auth" element={<Auth />} />
            <Route path="/home" element={<HomeDashboard />} />
            <Route path="/map" element={<MapView />} />
            <Route path="/report" element={<ReportIssue />} />
            <Route path="/complaints" element={<MyComplaints />} />
            <Route path="/complaint/:id" element={<ComplaintDetail />} />
            <Route path="/profile" element={<Profile />} />
            <Route path="/notifications" element={<Notifications />} />
            <Route path="/transparency" element={<Transparency />} />
            <Route path="/edit-profile" element={<EditProfile />} />
            <Route path="/settings/:type" element={<SettingsDetail />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </main>
        <BottomNav />
      </div>
    </BrowserRouter>
  );
}
