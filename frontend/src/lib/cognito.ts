import {
  CognitoUserPool,
  CognitoUser,
  AuthenticationDetails,
  CognitoUserAttribute,
  CognitoUserSession,
} from 'amazon-cognito-identity-js';

const userPool = new CognitoUserPool({
  UserPoolId: import.meta.env.VITE_COGNITO_USER_POOL_ID,
  ClientId: import.meta.env.VITE_COGNITO_CLIENT_ID,
});

export interface AuthUser {
  sub: string;
  email: string;
  displayName?: string;
}

const newUser = (email: string) => new CognitoUser({ Username: email, Pool: userPool });

const toAuthUser = (session: CognitoUserSession): AuthUser => {
  const payload = session.getIdToken().decodePayload();
  return {
    sub: payload.sub as string,
    email: (payload.email as string) ?? '',
    displayName: payload.name as string | undefined,
  };
};

// 現在の有効なセッションを取得。無効/未ログインなら null
const getCurrentSession = (): Promise<CognitoUserSession | null> =>
  new Promise((resolve) => {
    const user = userPool.getCurrentUser();
    if (!user) return resolve(null);
    user.getSession((err: Error | null, session: CognitoUserSession | null) => {
      if (err || !session || !session.isValid()) return resolve(null);
      resolve(session);
    });
  });

// アプリ起動時の復元用：保存済みセッションからユーザー情報を得る
export const getCurrentAuthUser = async (): Promise<AuthUser | null> => {
  const session = await getCurrentSession();
  return session ? toAuthUser(session) : null;
};

// axios 用：IDトークン取得。forceRefresh=true で期限切れ対策にリフレッシュ
export const getIdToken = (forceRefresh = false): Promise<string | null> =>
  new Promise((resolve) => {
    const user = userPool.getCurrentUser();
    if (!user) return resolve(null);
    user.getSession((err: Error | null, session: CognitoUserSession | null) => {
      if (err || !session) return resolve(null);
      if (!forceRefresh && session.isValid()) {
        return resolve(session.getIdToken().getJwtToken());
      }
      user.refreshSession(session.getRefreshToken(), (rErr, newSession) => {
        if (rErr || !newSession) return resolve(null);
        resolve(newSession.getIdToken().getJwtToken());
      });
    });
  });

// ログイン（SRP方式）
export const signIn = (email: string, password: string): Promise<AuthUser> =>
  new Promise((resolve, reject) => {
    const user = newUser(email);
    const details = new AuthenticationDetails({ Username: email, Password: password });
    user.authenticateUser(details, {
      onSuccess: (session) => resolve(toAuthUser(session)),
      onFailure: (err) => reject(err),
    });
  });

// 新規登録（確認コードがメール送信される）
export const signUp = (email: string, password: string, displayName?: string): Promise<void> =>
  new Promise((resolve, reject) => {
    // name は必須属性のため、未入力ならメールのローカル部で代替する
    const name = displayName?.trim() ? displayName.trim() : email.split('@')[0];
    const attributes = [
      new CognitoUserAttribute({ Name: 'email', Value: email }),
      new CognitoUserAttribute({ Name: 'name', Value: name }),
    ];
    userPool.signUp(email, password, attributes, [], (err) => {
      if (err) return reject(err);
      resolve();
    });
  });

// 確認コードでアカウントを有効化
export const confirmSignUp = (email: string, code: string): Promise<void> =>
  new Promise((resolve, reject) => {
    newUser(email).confirmRegistration(code, true, (err) => {
      if (err) return reject(err);
      resolve();
    });
  });

// 確認コードの再送
export const resendConfirmationCode = (email: string): Promise<void> =>
  new Promise((resolve, reject) => {
    newUser(email).resendConfirmationCode((err) => {
      if (err) return reject(err);
      resolve();
    });
  });

// ログアウト（ローカルのトークンを破棄）
export const signOut = (): void => {
  userPool.getCurrentUser()?.signOut();
};

// パスワードリセット：確認コードを送信
export const forgotPassword = (email: string): Promise<void> =>
  new Promise((resolve, reject) => {
    newUser(email).forgotPassword({
      onSuccess: () => resolve(),
      onFailure: (err) => reject(err),
    });
  });

// パスワードリセット：コード + 新パスワードで確定
export const confirmForgotPassword = (
  email: string,
  code: string,
  newPassword: string,
): Promise<void> =>
  new Promise((resolve, reject) => {
    newUser(email).confirmPassword(code, newPassword, {
      onSuccess: () => resolve(),
      onFailure: (err) => reject(err),
    });
  });
