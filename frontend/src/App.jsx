import { BrowserRouter, Navigate, Routes, Route } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import ProtectedRoute from './routes/ProtectedRoute';
import MainLayout from './layouts/MainLayout';
import Login from './pages/Login';
import Register from './pages/Register';
import Dashboard from './pages/Dashboard';
import DailyMission from './pages/DailyMission';
import DSAJourney from './pages/DSAJourney';
import DevelopmentRoadmap from './pages/DevelopmentRoadmap';
import CSCoreAcademy from './pages/CSCoreAcademy';
import ProjectLab from './pages/ProjectLab';
import ResumeCenter from './pages/ResumeCenter';
import InterviewArena from './pages/InterviewArena';
import Analytics from './pages/Analytics';
import Deadlines from './pages/Deadlines';
import Settings from './pages/Settings';

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />

          <Route element={<ProtectedRoute />}>
            <Route element={<MainLayout />}>
              <Route index element={<Dashboard />} />
              <Route path="dashboard" element={<Navigate to="/" replace />} />
              <Route path="daily-mission" element={<DailyMission />} />
              <Route path="dsa-journey" element={<DSAJourney />} />
              <Route path="development-roadmap" element={<DevelopmentRoadmap />} />
              <Route path="cs-core-academy" element={<CSCoreAcademy />} />
              <Route path="project-lab" element={<ProjectLab />} />
              <Route path="resume-center" element={<ResumeCenter />} />
              <Route path="interview-arena" element={<InterviewArena />} />
              <Route path="analytics" element={<Analytics />} />
              <Route path="deadlines" element={<Deadlines />} />
              <Route path="settings" element={<Settings />} />
            </Route>
          </Route>
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}
