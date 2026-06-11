import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';

export const SignupPage = () => {
  const { signup, confirmSignup, login, resendCode } = useAuth();
  const navigate = useNavigate();
  const [step, setStep] = useState<'form' | 'confirm'>('form');
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [code, setCode] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [resent, setResent] = useState(false);

  const errorName = (err: unknown) =>
    typeof err === 'object' && err !== null && 'name' in err ? (err as { name: string }).name : '';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (password !== confirm) {
      setError('パスワードが一致しません');
      return;
    }
    if (password.length < 8) {
      setError('パスワードは8文字以上で入力してください');
      return;
    }
    setLoading(true);
    try {
      await signup(email, password, displayName || undefined);
      setStep('confirm');
    } catch (err: unknown) {
      if (errorName(err) === 'UsernameExistsException') {
        setError('このメールアドレスはすでに登録されています');
      } else if (errorName(err) === 'InvalidPasswordException') {
        setError('パスワードがポリシーを満たしていません（英大文字・小文字・数字・記号を含む8文字以上）');
      } else {
        setError('登録に失敗しました。しばらく後に再試行してください');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleConfirm = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    // 確認とログインを分離し、どちらで失敗したか切り分ける
    try {
      await confirmSignup(email, code.trim());
    } catch (err: unknown) {
      console.error('[confirmSignup error]', err);
      const name = errorName(err);
      if (name === 'CodeMismatchException') {
        setError('確認コードが正しくありません');
      } else if (name === 'ExpiredCodeException') {
        setError('確認コードの有効期限が切れています。再送してください');
      } else {
        setError('確認に失敗しました。コードを確認してください');
      }
      setLoading(false);
      return;
    }

    try {
      // 確認できたらそのままログインしてトップへ
      await login(email, password);
      navigate('/');
    } catch (err: unknown) {
      console.error('[auto-login after confirm error]', err);
      setError('確認は完了しましたが自動ログインに失敗しました。ログイン画面からお試しください');
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    setError(null);
    setResent(false);
    try {
      await resendCode(email);
      setResent(true);
    } catch {
      setError('確認コードの再送に失敗しました');
    }
  };

  return (
    <main className="flex min-h-screen items-center justify-center p-4">
      <div className="w-full max-w-sm">
        <h1 className="mb-6 text-center text-2xl font-bold text-primary">
          {step === 'form' ? '新規登録' : 'メールアドレスの確認'}
        </h1>

        {step === 'form' ? (
          <>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label htmlFor="displayName" className="mb-1 block text-sm font-medium">
                  ニックネーム（任意）
                </label>
                <input
                  id="displayName"
                  type="text"
                  autoComplete="nickname"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary/50"
                  placeholder="例: 映画好き太郎"
                />
              </div>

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
                  パスワード（8文字以上）
                </label>
                <input
                  id="password"
                  type="password"
                  autoComplete="new-password"
                  required
                  minLength={8}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary/50"
                />
              </div>

              <div>
                <label htmlFor="confirm" className="mb-1 block text-sm font-medium">
                  パスワード（確認）
                </label>
                <input
                  id="confirm"
                  type="password"
                  autoComplete="new-password"
                  required
                  value={confirm}
                  onChange={(e) => setConfirm(e.target.value)}
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary/50"
                />
              </div>

              {error && (
                <p className="rounded bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full rounded-lg bg-primary py-2.5 font-semibold text-white transition-colors hover:bg-primary/90 disabled:opacity-50"
              >
                {loading ? '登録中...' : '登録する'}
              </button>
            </form>

            <p className="mt-4 text-center text-sm text-gray-600">
              すでにアカウントをお持ちの方は{' '}
              <Link to="/login" className="text-primary hover:underline">
                ログイン
              </Link>
            </p>
          </>
        ) : (
          <form onSubmit={handleConfirm} className="space-y-4">
            <p className="text-sm text-gray-600">
              <span className="font-medium">{email}</span> 宛に確認コードを送信しました。
              メールに記載された6桁のコードを入力してください。
            </p>
            <div>
              <label htmlFor="code" className="mb-1 block text-sm font-medium">
                確認コード
              </label>
              <input
                id="code"
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                required
                value={code}
                onChange={(e) => setCode(e.target.value)}
                className="w-full rounded-lg border border-gray-300 px-3 py-2 tracking-widest focus:outline-none focus:ring-2 focus:ring-primary/50"
                placeholder="123456"
              />
            </div>

            {resent && (
              <p className="rounded bg-green-50 px-3 py-2 text-sm text-green-700">
                確認コードを再送しました。
              </p>
            )}
            {error && (
              <p className="rounded bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-lg bg-primary py-2.5 font-semibold text-white transition-colors hover:bg-primary/90 disabled:opacity-50"
            >
              {loading ? '確認中...' : '確認して登録を完了'}
            </button>

            <button
              type="button"
              onClick={handleResend}
              className="w-full text-center text-sm text-primary hover:underline"
            >
              確認コードを再送する
            </button>
          </form>
        )}
      </div>
    </main>
  );
};
