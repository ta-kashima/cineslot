# CineSlot

空き時間に合わせて映画プランを提案する Web アプリケーションです。
視聴可能な時間・契約中の配信サービス・好みのジャンルから、ぴったりの「1本／2本／3本」の鑑賞プランを提案します。

A web application that suggests movie-watching plans based on your available free time.
It recommends single / double / triple feature plans that fit your available time, streaming subscriptions, and genre preferences.

---

## 主な機能 / Features

- **プラン提案**：空き時間・配信サービス・ジャンル・評価・公開年から最適な鑑賞プランを生成
- **シャッフル**：別の候補で再提案
- **お気に入り**：気になる映画を保存
- **視聴履歴**：「視聴済み」「観たい」を記録、統計表示
- **おすすめ**：シリーズ続編の優先提案＋嗜好スコアによるパーソナライズ
- **ジャンル嗜好設定**：★評価で好みを登録し提案順位に反映
- **認証**：Amazon Cognito（メール／パスワード）

---

## 技術スタック / Tech Stack

**フロントエンド**
- React 18 + TypeScript
- Vite
- Tailwind CSS
- React Router
- Zustand
- Amazon Cognito（amazon-cognito-identity-js）

**バックエンド**
- Node.js + Express + TypeScript
- Prisma ORM + PostgreSQL
- Amazon Cognito（aws-jwt-verify で IDトークン検証）
- TMDB API（映画データ取得）
- Zod（バリデーション）
- Vitest（単体テスト）

---

## セットアップ / Setup

### 前提 / Prerequisites
- Node.js
- PostgreSQL
- AWS アカウント（Amazon Cognito ユーザープール）
- TMDB API トークン

### バックエンド / Backend

```bash
cd backend
npm install
cp .env.example .env   # .env を編集して各値を設定
npm run db:generate    # Prisma クライアント生成
npm run db:migrate     # マイグレーション適用
npm run dev            # http://localhost:3001
```

### フロントエンド / Frontend

```bash
cd frontend
npm install
cp .env.example .env   # .env を編集して各値を設定
npm run dev            # http://localhost:5173
```

### テスト / Test

```bash
cd backend
npm test
```

---

## 環境変数 / Environment Variables

各ディレクトリの `.env.example` を参照してください。
（機密値はリポジトリに含めていません。）

See `.env.example` in each directory for required variables.
(Secret values are not included in this repository.)

**backend**
- `DATABASE_URL` — PostgreSQL 接続文字列
- `TMDB_READ_ACCESS_TOKEN` — TMDB API v4 読み取りトークン
- `COGNITO_USER_POOL_ID` / `COGNITO_CLIENT_ID` — Amazon Cognito（IDトークン検証）
- `ALLOWED_ORIGINS` — CORS 許可オリジン（カンマ区切り）

**frontend**
- `VITE_API_BASE_URL` — API のベース URL
- `VITE_COGNITO_USER_POOL_ID` / `VITE_COGNITO_CLIENT_ID` — Amazon Cognito 設定値

---

## ライセンス / License

このリポジトリに含まれるすべてのコード・資料は著作権により保護されています。
著作権者の明示的な許可なく、以下の行為を一切禁止します：

- 複製
- 改変
- 再配布
- 商用利用
- 他プロジェクトへの組み込み

本リポジトリの内容は「閲覧のみ」を目的として公開されています。
この条件に同意しない場合は、閲覧を中止してください。

---

All content in this repository is protected by copyright.
The following actions are strictly prohibited without explicit permission from the copyright holder:

- Copying
- Modification
- Redistribution
- Commercial use
- Integration into other projects

This repository is made available for viewing purposes only.
If you do not agree to these terms, please refrain from viewing the contents.
