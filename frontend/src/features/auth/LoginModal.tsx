import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLoginModalStore } from '../../store/useLoginModalStore';
import { useLoginForm } from './useLoginForm';

export const LoginModal = () => {
  const { isOpen, close } = useLoginModalStore();
  const navigate = useNavigate();
  const { email, setEmail, password, setPassword, error, loading, handleSubmit } =
    useLoginForm(close);

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => { if (e.key === 'Escape') close(); };
    document.addEventListener('keydown', handleKey);
    return () => document.removeEventListener('keydown', handleKey);
  }, [isOpen, close]);

  if (!isOpen) return null;

  const handleBackdropClick = (e: React.MouseEvent) => {
    if (e.target === e.currentTarget) close();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      onClick={handleBackdropClick}
    >
      <div className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-xl">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-bold">ログイン</h2>
          <button
            onClick={close}
            className="text-gray-400 hover:text-gray-600"
            aria-label="閉じる"
          >
            ✕
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3">
          <div>
            <label htmlFor="modal-email" className="mb-1 block text-sm font-medium">
              メールアドレス
            </label>
            <input
              id="modal-email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/50"
            />
          </div>

          <div>
            <label htmlFor="modal-password" className="mb-1 block text-sm font-medium">
              パスワード
            </label>
            <input
              id="modal-password"
              type="password"
              autoComplete="current-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/50"
            />
          </div>

          {error && (
            <p className="rounded bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-lg bg-primary py-2.5 text-sm font-semibold text-white transition-colors hover:bg-primary/90 disabled:opacity-50"
          >
            {loading ? 'ログイン中...' : 'ログイン'}
          </button>
        </form>

        <div className="mt-3 text-center text-sm text-gray-600">
          アカウントをお持ちでない方は{' '}
          <button
            onClick={() => { close(); navigate('/signup'); }}
            className="text-primary hover:underline"
          >
            新規登録
          </button>
        </div>
      </div>
    </div>
  );
};
