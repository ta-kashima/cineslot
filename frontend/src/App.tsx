import { Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { NavBar } from './shared/components/NavBar';
import { LoginModal } from './features/auth/LoginModal';
import { FullScreenSpinner } from './shared/components/Spinner';
import { SearchPage } from './features/search/SearchPage';
import { PlanPage } from './features/plan/PlanPage';
import { LoginPage } from './features/auth/LoginPage';
import { SignupPage } from './features/auth/SignupPage';
import { FavoritesPage } from './features/favorites/FavoritesPage';
import { PreferencesPage } from './features/preferences/PreferencesPage';
import { MyPage } from './features/mypage/MyPage';
import type { ReactNode } from 'react';

/** ログイン済みユーザーのみアクセス可能 */
const PrivateRoute = ({ children }: { children: ReactNode }) => {
  const { user, isLoading } = useAuth();
  if (isLoading) return <FullScreenSpinner />;
  if (!user) return <Navigate to="/login" replace />;
  return <>{children}</>;
};

const AppRoutes = () => {
  const { isLoading } = useAuth();
  if (isLoading) return <FullScreenSpinner />;

  return (
    <>
      <NavBar />
      <LoginModal />
      <Routes>
        <Route path="/" element={<SearchPage />} />
        <Route path="/plans" element={<PlanPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/signup" element={<SignupPage />} />
        <Route
          path="/favorites"
          element={
            <PrivateRoute>
              <FavoritesPage />
            </PrivateRoute>
          }
        />
        <Route
          path="/preferences"
          element={
            <PrivateRoute>
              <PreferencesPage />
            </PrivateRoute>
          }
        />
        <Route
          path="/mypage"
          element={
            <PrivateRoute>
              <MyPage />
            </PrivateRoute>
          }
        />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </>
  );
};

export const App = () => (
  <AuthProvider>
    <AppRoutes />
  </AuthProvider>
);
