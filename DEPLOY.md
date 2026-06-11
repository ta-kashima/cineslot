# CineSlot AWS デプロイ手順

オールAWS構成（EC2 + RDS + CloudFront + Cognito）でのデプロイ手順書。
学習・ポートフォリオ目的。認証は Firebase から Amazon Cognito へ移行する。

## 構成図

```
ブラウザ
   │ HTTPS
   ▼
CloudFront ──(HTTP origin)──▶ EC2 [Nginx → Node(pm2)] ──▶ RDS(PostgreSQL)
                                     │
                                認証: Cognito(JWT検証)
                                映画: TMDB API
```

| 構成要素 | サービス | 備考 |
|---------|---------|------|
| フロント＋バック | EC2 1台（Amazon Linux 2023, t3.micro） | Nginxで静的配信＋/apiをNodeへリバースプロキシ、pm2常駐 |
| DB | RDS PostgreSQL (db.t4g.micro) | 5432はEC2のSGからのみ許可 |
| 認証 | Amazon Cognito (User Pool) | USER_PASSWORD_AUTH方式 |
| HTTPS | CloudFront | ドメイン不要で https://xxxx.cloudfront.net を無料発行 |
| 映画データ | TMDB API | 変更なし |

---

## 料金の目安（東京リージョン / 低トラフィック / ¥150/$）

- **1年目（無料枠）**: ≈ $0〜2/月（EC2・RDS の750h無料、CloudFront 1TB永年無料、Cognito 1万MAU永年無料）
- **2年目以降**: ≈ $32〜35/月（約¥5,000）。Reserved Instance / Savings Plan で ≈ $22/月まで圧縮可能
- 最大のコスト要因は RDS。CloudFront・Cognito は低トラフィックなら実質ゼロ
- 注意: 無料枠の750hは1台分。パブリックIPv4は2024年から有料（$3.6/月）

---

## Phase 0：事前準備（AWS基礎）

学んでおくと良いトピック:

| トピック | 用途 |
|---------|------|
| IAM | ルートではなくIAMユーザーで作業 |
| VPC / サブネット / セキュリティグループ | EC2・RDSのネットワークと通信制御 |
| EC2（起動・SSH・EBS） | アプリ実行サーバー |
| RDS（作成・接続） | マネージドPostgreSQL |
| CloudFront（CDN・HTTPS） | HTTPS化 |
| Cognito（User Pool・JWT） | 認証 |
| 料金・無料枠・Billing アラート | 課金事故防止 |

> 最初に Billing の予算アラート（例: $5超で通知）を設定しておくこと。

---

## Phase 1：認証を Cognito に移行（ローカル作業）

### 1-1. Cognito User Pool 作成（コンソール / 東京リージョン）

1. Cognito → 「ユーザープールを作成」
2. サインインオプション: **Eメール**
3. パスワードポリシー: デフォルト
4. MFA: **なし**（後で有効化可）
5. セルフサービスのサインアップ: **有効**
6. 必須属性: **email** + **name**（displayName用）
7. Eメール送信: 「Cognitoでメール送信」（無料枠 1日50通）
8. アプリケーションクライアント:
   - タイプ: **パブリッククライアント**（SPA）
   - 名前: `cineslot-web`
   - **クライアントシークレットを生成しない**
   - 認証フロー: **ALLOW_USER_PASSWORD_AUTH** と **ALLOW_REFRESH_TOKEN_AUTH** を有効化
9. 控える値:
   - ユーザープール ID（`ap-northeast-1_XXXXXXXXX`）
   - アプリクライアント ID
   - リージョン（`ap-northeast-1`）

### 1-2. コード移行

- フロント: `lib/firebase.ts` → Cognito SDK（`amazon-cognito-identity-js` または Amplify Auth）、`contexts/AuthContext.tsx`、`lib/axios.ts` のトークン取得
- バック: `middleware/auth.ts` を Cognito JWT 検証（JWKS から公開鍵取得）に変更、`config/firebase.ts` 削除、`config/env.ts` を Cognito 系へ
- サインアップのメール確認コード: **確認画面を追加**（推奨）or **Pre Sign-up Lambda で自動確認**

> 注意: Cognito はデフォルトでサインアップ時にメール確認コードが必要（Firebaseのメール/パスワードは不要だった）。

### 1-3. ローカルで動作確認

- 新規登録・ログイン・ログアウト・認証付きAPI（お気に入り等）が動くこと

---

## Phase 2：RDS（PostgreSQL）を作成

1. RDS → PostgreSQL 作成
   - db.t4g.micro / 20GB / シングルAZ（無料枠）
   - マスターユーザー名・パスワードを設定
   - RDS用セキュリティグループ: **5432 を EC2のSG（cineslot-ec2-sg）からのみ**許可
2. エンドポイントから接続文字列 `DATABASE_URL` を組み立て
   - `postgresql://USER:PASSWORD@ENDPOINT:5432/DBNAME?schema=public`
3. ローカル or EC2 から `prisma migrate deploy` でスキーマ適用

---

## Phase 3：EC2 にデプロイ（HTTPで公開）

### 3-1. キーペア作成
- EC2 → キーペア → `cineslot-key`（RSA / .pem）→ 安全に保管

### 3-2. EC2 起動
- AMI: **Amazon Linux 2023** / タイプ: **t3.micro**
- キーペア: `cineslot-key`
- セキュリティグループ `cineslot-ec2-sg`:
  | タイプ | ポート | ソース |
  |-------|-------|-------|
  | SSH | 22 | マイIP |
  | HTTP | 80 | 0.0.0.0/0 |
  | HTTPS | 443 | 0.0.0.0/0 |
- ストレージ: 8〜20GB（gp3）

### 3-3. SSH接続 + 環境構築

```bash
ssh -i "cineslot-key.pem" ec2-user@<EC2公開DNS>

# Node.js（例: nvm 経由）/ git / nginx / pm2 をインストール
sudo dnf install -y git nginx
# Node.js は nvm または dnf module でインストール
npm install -g pm2
```

### 3-4. コード取得

```bash
git clone https://github.com/ta-kashima/cineslot.git
cd cineslot
```

### 3-5. バックエンド

```bash
cd backend
# .env を作成（DATABASE_URL, TMDB_*, Cognito設定, ALLOWED_ORIGINS）
npm install
npx prisma migrate deploy
npm run build
pm2 start dist/main.js --name cineslot-api
pm2 save
pm2 startup   # 再起動時に自動復帰
```

### 3-6. フロントエンド

```bash
cd ../frontend
# .env を作成（VITE_API_BASE_URL=/api, Cognito設定）
npm install
npm run build
# dist/ を Nginx 配信ディレクトリへ
sudo cp -r dist/* /usr/share/nginx/html/
```

### 3-7. Nginx 設定

`/etc/nginx/conf.d/cineslot.conf` の例:

```nginx
server {
    listen 80;
    server_name _;

    root /usr/share/nginx/html;
    index index.html;

    # SPA: 全パスを index.html へフォールバック
    location / {
        try_files $uri $uri/ /index.html;
    }

    # API は Node にリバースプロキシ
    location /api/ {
        proxy_pass http://localhost:3001;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```

```bash
sudo nginx -t && sudo systemctl restart nginx
sudo systemctl enable nginx
```

### 3-8. 動作確認
- `http://<EC2公開DNS>` でアプリが表示されること

---

## Phase 4：CloudFront で HTTPS化（ゴール）

1. CloudFront ディストリビューション作成
   - オリジン: **EC2の公開DNS**（プロトコル: HTTP only）
   - ビューワープロトコルポリシー: **Redirect HTTP to HTTPS**
   - キャッシュ動作:
     - デフォルト（静的）: キャッシュ有効
     - `/api/*`: 別ビヘイビアを追加し **キャッシュ無効 + 全HTTPメソッド許可 + ヘッダ/クエリ/Cookie を転送**
2. `https://xxxx.cloudfront.net` が有効な証明書付きで発行される
3. 設定の更新と再ビルド:
   - フロント `VITE_API_BASE_URL`（/api のままでOK、同一ドメイン経由のため）
   - バック `ALLOWED_ORIGINS` に CloudFront ドメインを追加
4. Cognito 側で必要なら CloudFront ドメインを許可
5. `https://xxxx.cloudfront.net` で動作確認 → 完成

---

## 再開時の最初の一歩

AWS の学習が終わったら、**Cognito の User Pool を作成し、ユーザープールID / クライアントID / リージョンの3点を控えた状態**から再開する。そこから Phase 1 のコード移行に着手する。
