import { CognitoJwtVerifier } from 'aws-jwt-verify';
import { env } from './env';

// Cognito の IDトークンを検証する verifier。
// JWKS（公開鍵）は初回検証時に取得され、ライブラリ内でキャッシュされる。
export const idTokenVerifier = CognitoJwtVerifier.create({
  userPoolId: env.COGNITO_USER_POOL_ID,
  tokenUse: 'id',
  clientId: env.COGNITO_CLIENT_ID,
});
