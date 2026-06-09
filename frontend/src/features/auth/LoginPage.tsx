import { Link, useNavigate } from 'react-router-dom';
import { useLoginForm } from './useLoginForm';

export const LoginPage = () => {
  const navigate = useNavigate();
  const {
    email, setEmail,
    password, setPassword,
    error, loading, handleSubmit,
    showReset, resetSent, resetLoading, resetError,
    handleResetPassword, toggleReset,
  } = useLoginForm(() => navigate('/'));

  return (
    <main className="flex min-h-screen items-center justify-center p-4">
      <div className="w-full max-w-sm">
        <h1 className="mb-6 text-center text-2xl font-bold text-primary">
          {showReset ? 'パスワードのリセット' : 'ログイン'}
        </h1>

        {showReset ? (
          <div className="space-y-4">
            {resetSent ? (
              <p className="rounded bg-green-50 px-3 py-2 text-sm text-green-700">
                リセットメールを送信しました。メールをご確認ください。
              </p>
            ) : (
              <form onSubmit={handleResetPassword} className="space-y-4">
                <p className="text-sm text-gray-600">
                  登録済みのメールアドレスを入力してください。パスワードリセット用のリンクを送信します。
                </p>
                <div>
                  <label htmlFor="email" className="mb-1 block text-sm font-medium">
                    メールアドレス
                  </label>
                  <input
                    id="email"
                    type="email"
                    autoComplete="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full rounded-lg border border-gray-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary/50"
                  />
                </div>
                {resetError && (
                  <p className="rounded bg-red-50 px-3 py-2 text-sm text-red-700">{resetError}</p>
                )}
                <button
                  type="submit"
                  disabled={resetLoading}
                  className="w-full rounded-lg bg-primary py-2.5 font-semibold text-white transition-colors hover:bg-primary/90 disabled:opacity-50"
                >
                  {resetLoading ? '送信中...' : 'リセットメールを送信'}
                </button>
              </form>
            )}
            <button
              type="button"
              onClick={toggleReset}
              className="w-full text-center text-sm text-primary hover:underline"
            >
              ← ログインに戻る
            </button>
          </div>
        ) : (
          <>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label htmlFor="email" className="mb-1 block text-sm font-medium">
                  メールアドレス
                </label>
                <input
                  id="email"
                  type="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary/50"
                />
              </div>

              <div>
                <label htmlFor="password" className="mb-1 block text-sm font-medium">
                  パスワード
                </label>
                <input
                  id="password"
                  type="password"
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary/50"
                />
                <button
                  type="button"
                  onClick={toggleReset}
                  className="mt-1 text-xs text-primary hover:underline"
                >
                  パスワードをお忘れですか？
                </button>
              </div>

              {error && (
                <p className="rounded bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full rounded-lg bg-primary py-2.5 font-semibold text-white transition-colors hover:bg-primary/90 disabled:opacity-50"
              >
                {loading ? 'ログイン中...' : 'ログイン'}
              </button>
            </form>

            <p className="mt-4 text-center text-sm text-gray-600">
              アカウントをお持ちでない方は{' '}
              <Link to="/signup" className="text-primary hover:underline">
                新規登録
              </Link>
            </p>
          </>
        )}
      </div>
    </main>
  );
};
