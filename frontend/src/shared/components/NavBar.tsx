import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { useLoginModalStore } from '../../store/useLoginModalStore';

export const NavBar = () => {
  const { user, logout } = useAuth();
  const { open } = useLoginModalStore();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  return (
    <header className="sticky top-0 z-40 border-b border-gray-200 bg-white shadow-sm">
      <div className="mx-auto flex h-14 max-w-5xl items-center justify-between px-4">
        <Link to="/" className="text-xl font-bold text-primary">
          CineSlot
        </Link>

        <nav className="flex items-center gap-4 text-sm">
          {user ? (
            <>
              <Link
                to="/favorites"
                className="text-gray-600 transition-colors hover:text-primary"
              >
                お気に入り
              </Link>
              <Link
                to="/preferences"
                className="text-gray-600 transition-colors hover:text-primary"
              >
                嗜好設定
              </Link>
              <Link
                to="/mypage"
                className="text-gray-600 transition-colors hover:text-primary"
              >
                マイページ
              </Link>
              <button
                onClick={handleLogout}
                className="text-gray-600 transition-colors hover:text-primary"
              >
                ログアウト
              </button>
            </>
          ) : (
            <button
              onClick={open}
              className="rounded-lg bg-primary px-4 py-1.5 text-white transition-colors hover:bg-primary/90"
            >
              ログイン
            </button>
          )}
        </nav>
      </div>
    </header>
  );
};
