import * as admin from 'firebase-admin';
import { env } from './env';

admin.initializeApp({
  credential: admin.credential.cert({
    projectId: env.FIREBASE_PROJECT_ID,
    clientEmail: env.FIREBASE_CLIENT_EMAIL,
    // 環境変数に設定した \n リテラルを実際の改行に戻す（秘密鍵は複数行のため必須）
    privateKey: env.FIREBASE_PRIVATE_KEY.replace(/\\n/g, '\n'),
  }),
});

export { admin };
