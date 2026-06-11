import { useState } from 'react';
import { forgotPassword, confirmForgotPassword } from '../../lib/cognito';
import { useAuth } from '../../contexts/AuthContext';

export const useLoginForm = (onSuccess: () => void) => {
  const { login } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  // パスワードリセット（Cognito はコード方式：コード送信 → コード+新パスワードで確定）
  const [showReset, setShowReset] = useState(false);
  const [resetStep, setResetStep] = useState<'request' | 'confirm'>('request');
  const [resetCode, setResetCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [resetDone, setResetDone] = useState(false);
  const [resetLoading, setResetLoading] = useState(false);
  const [resetError, setResetError] = useState<string | null>(null);

  const errorName = (err: unknown) =>
    typeof err === 'object' && err !== null && 'name' in err ? (err as { name: string }).name : '';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      await login(email, password);
      onSuccess();
    } catch (err: unknown) {
      console.error('[login error]', err);
      if (errorName(err) === 'UserNotConfirmedException') {
        setError('メールアドレスの確認が完了していません。登録時の確認コードを入力してください');
      } else {
        setError('メールアドレスまたはパスワードが正しくありません');
      }
    } finally {
      setLoading(false);
    }
  };

  // リセット用コードを送信
  const handleRequestReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setResetError(null);
    setResetLoading(true);
    try {
      await forgotPassword(email);
      setResetStep('confirm');
    } catch {
      setResetError('コードの送信に失敗しました。メールアドレスを確認してください');
    } finally {
      setResetLoading(false);
    }
  };

  // コード + 新パスワードでリセットを確定
  const handleConfirmReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setResetError(null);
    if (newPassword.length < 8) {
      setResetError('パスワードは8文字以上で入力してください');
      return;
    }
    setResetLoading(true);
    try {
      await confirmForgotPassword(email, resetCode.trim(), newPassword);
      setResetDone(true);
    } catch (err: unknown) {
      const name = errorName(err);
      if (name === 'CodeMismatchException') {
        setResetError('確認コードが正しくありません');
      } else if (name === 'ExpiredCodeException') {
        setResetError('確認コードの有効期限が切れています。最初からやり直してください');
      } else if (name === 'InvalidPasswordException') {
        setResetError('パスワードがポリシーを満たしていません（英大文字・小文字・数字・記号を含む8文字以上）');
      } else {
        setResetError('パスワードのリセットに失敗しました');
      }
    } finally {
      setResetLoading(false);
    }
  };

  const toggleReset = () => {
    setShowReset((v) => !v);
    setResetStep('request');
    setResetCode('');
    setNewPassword('');
    setResetDone(false);
    setResetError(null);
    setError(null);
  };

  return {
    email, setEmail,
    password, setPassword,
    error, loading, handleSubmit,
    // reset
    showReset, resetStep, resetDone, resetLoading, resetError,
    resetCode, setResetCode, newPassword, setNewPassword,
    handleRequestReset, handleConfirmReset, toggleReset,
  };
};
