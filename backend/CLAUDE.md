# Rules

## Git操作
- git commit / push / pull / merge / rebase は実行しない
- git status / log / diff などの読み取りはユーザーの許可を得てから実行する

## 機密ファイルの取り扱い
- .env、.env.local、.env.production など環境変数ファイルは閲覧・更新・削除を行わない
- APIキー・パスワード・トークン・秘密鍵などの機密データが含まれる可能性があるファイルも同様に操作しない
- 対象ファイルの例: .env*, *.pem, *.key, *secret*, *credential*, *token*, config/secrets.* など
- ユーザーが許可した場合も、機密データが含まれる可能性があることを明示したうえで複数回確認を行う
- いかなる場合も機密データをチャットや出力に表示しない
