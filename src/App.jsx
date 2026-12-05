import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext.jsx';
import MainLayout from './layouts/MainLayout.jsx';
import AdminDashboardPage from './pages/AdminDashboardPage.jsx';
import DashboardPage from './pages/DashboardPage.jsx';
import StudentsPage from './pages/StudentsPage.jsx';
import AIAssistantPage from './pages/AIAssistantPage.jsx';
import StudyMaterialsPage from './pages/StudyMaterialsPage.jsx';
import CoursesPage from './pages/CoursesPage.jsx';
import AttendancePage from './pages/AttendancePage.jsx';
import AnnouncementsPage from './pages/AnnouncementsPage.jsx';
import SettingsPage from './pages/SettingsPage.jsx';
import ProfilePage from './pages/ProfilePage.jsx';
import AuthPage from './pages/AuthPage.jsx';
import MessagesPage from './pages/MessagesPage.jsx';
import { PreferencesProvider } from './context/PreferencesContext.jsx';

function getHomeRoute(user) {
  return user?.role === 'SUPER_ADMIN' ? '/admin' : '/dashboard';
}

function ProtectedRoute({ children, allowedRoles = ['STUDENT', 'SUPER_ADMIN'] }) {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" replace />;
  if (!allowedRoles.includes(user.role)) return <Navigate to={getHomeRoute(user)} replace />;
  return children;
}

function AppRoutes() {
  const { user, isInitializing } = useAuth();

  if (isInitializing) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-950 text-slate-300">
        Ulgama giriş barlanýar...
      </div>
    );
  }

  return (
    <Routes>
      <Route
        path="/"
        element={<Navigate to={user ? getHomeRoute(user) : '/login'} replace />}
      />
      <Route
        path="/dashboard"
        element={
          <ProtectedRoute allowedRoles={['STUDENT']}>
            <MainLayout>
              <DashboardPage />
            </MainLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin"
        element={
          <ProtectedRoute allowedRoles={['SUPER_ADMIN']}>
            <MainLayout>
              <AdminDashboardPage />
            </MainLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/assistant"
        element={
          <ProtectedRoute>
            <MainLayout>
              <AIAssistantPage />
            </MainLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/materials"
        element={
          <ProtectedRoute>
            <MainLayout>
              <StudyMaterialsPage />
            </MainLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/courses"
        element={
          <ProtectedRoute>
            <MainLayout>
              <CoursesPage />
            </MainLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/students"
        element={
          <ProtectedRoute allowedRoles={['SUPER_ADMIN']}>
            <MainLayout>
              <StudentsPage />
            </MainLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/messages"
        element={
          <ProtectedRoute>
            <MainLayout>
              <MessagesPage />
            </MainLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/attendance"
        element={
          <ProtectedRoute>
            <MainLayout>
              <AttendancePage />
            </MainLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/announcements"
        element={
          <ProtectedRoute>
            <MainLayout>
              <AnnouncementsPage />
            </MainLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/settings"
        element={
          <ProtectedRoute>
            <MainLayout>
              <SettingsPage />
            </MainLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/profile"
        element={
          <ProtectedRoute>
            <MainLayout>
              <ProfilePage />
            </MainLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/login"
        element={user ? <Navigate to={getHomeRoute(user)} replace /> : <AuthPage mode="login" />}
      />
      <Route
        path="/register"
        element={user ? <Navigate to={getHomeRoute(user)} replace /> : <AuthPage mode="register" />}
      />
      <Route path="*" element={<Navigate to={user ? getHomeRoute(user) : '/login'} replace />} />
    </Routes>
  );
}

export default function App() {
  return (
    <PreferencesProvider>
      <AuthProvider>
        <BrowserRouter basename={import.meta.env.BASE_URL}>
          <AppRoutes />
        </BrowserRouter>
      </AuthProvider>
    </PreferencesProvider>
  );
}
