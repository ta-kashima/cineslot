import React, { createContext, useContext, useEffect, useState } from 'react';
import {
  AuthUser,
  getCurrentAuthUser,
  signIn,
  signUp as cognitoSignUp,
  confirmSignUp as cognitoConfirmSignUp,
  resendConfirmationCode,
  signOut as cognitoSignOut,
} from '../lib/cognito';
import { apiClient } from '../lib/axios';

interface AuthContextValue {
  user: AuthUser | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  login: (email: string, password: string) => Promise<void>;
  signup: (email: string, password: string, displayName?: string) => Promise<void>;
  confirmSignup: (email: string, code: string) => Promise<void>;
  resendCode: (email: string) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

// ログイン後に DB の User レコードを upsert する（外部キー制約対策）
const syncUser = async () => {
  try {
    await apiClient.get('/auth/me');
  } catch (err) {
    console.error('ユーザー情報の同期に失敗しました', err);
  }
};

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // 起動時：保存済みセッションがあれば復元
  useEffect(() => {
    (async () => {
      const current = await getCurrentAuthUser();
      if (current) await syncUser();
      setUser(current);
      setIsLoading(false);
    })();
  }, []);

  const login = async (email: string, password: string) => {
    const authUser = await signIn(email, password);
    await syncUser();
    setUser(authUser);
  };

  // 登録のみ。確認コード入力 → confirmSignup → login の流れで利用する
  const signup = async (email: string, password: string, displayName?: string) => {
    await cognitoSignUp(email, password, displayName);
  };

  const confirmSignup = async (email: string, code: string) => {
    await cognitoConfirmSignUp(email, code);
  };

  const resendCode = async (email: string) => {
    await resendConfirmationCode(email);
  };

  const logout = async () => {
    cognitoSignOut();
    setUser(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        isLoading,
        isAuthenticated: user !== null,
        login,
        signup,
        confirmSignup,
        resendCode,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = (): AuthContextValue => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
};
