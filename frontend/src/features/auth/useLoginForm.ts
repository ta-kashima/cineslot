import { useState } from 'react';
import { sendPasswordResetEmail } from 'firebase/auth';
import { auth } from '../../lib/firebase';
import { useAuth } from '../../contexts/AuthContext';

export const useLoginForm = (onSuccess: () => void) => {
  const { login } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const [showReset, setShowReset] = useState(false);
  const [resetSent, setResetSent] = useState(false);
  const [resetLoading, setResetLoading] = useState(false);
  const [resetError, setResetError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      await login(email, password);
      onSuccess();
    } catch {
      setError('メールアドレスまたはパスワードが正しくありません');
    } finally {
      setLoading(false);
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setResetError(null);
    setResetLoading(true);
    try {
      await sendPasswordResetEmail(auth, email);
      setResetSent(true);
    } catch {
      setResetError('メールの送信に失敗しました。メールアドレスを確認してください。');
    } finally {
      setResetLoading(false);
    }
  };

  const toggleReset = () => {
    setShowReset((v) => !v);
    setResetSent(false);
    setResetError(null);
    setError(null);
  };

  return {
    email, setEmail,
    password, setPassword,
    error, loading, handleSubmit,
    showReset, resetSent, resetLoading, resetError,
    handleResetPassword, toggleReset,
  };
};
