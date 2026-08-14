# Tracking-Parking — Web (tracking-parking-web)

React + Vite + MUI 製の公開ビューア。各駐車場の空き台数を5秒ごとに自動更新して表示する。
閲覧自体はログイン不要。Googleでサインインすると、その場で駐車台数を1台単位で手動増減できる
（実行委員の `NN.x.姓.nutfes@gmail.com` 形式のアカウントであれば誰でも、承認リストは不要）。
駐車場・デバイスの登録やリセットなど、より強い操作権限が要る機能は
[admin-web](https://github.com/NUTFes/tracking-parking-admin-web) の担当。

[tracking-parking-center](https://github.com/NUTFes/tracking-parking-center) から
`services/web` としてcloneして使う想定（プロジェクト全体のセットアップ手順はそちらを参照）。

## フロントエンド開発

```bash
cp .env.example .env   # VITE_API_BASE_URL・VITE_GOOGLE_CLIENT_ID
npm install
npm run dev      # http://localhost:5173
npm run build    # 型チェック + 本番ビルド
```

`admin-web` とは別々の Vite プロジェクトで、`src/api` 配下のAPIクライアントなどのコードは
意図的に重複させている（2画面だけの規模でモノレポの共有パッケージ化をするほどではないため）。
API のレスポンス型を変更した場合は `admin-web` 側にも反映すること。

## 認証（クライアント側の実装）

`admin-web` とは認証の作りが根本的に異なる。ここにはサーバー側セッション（アクセストークン・
リフレッシュトークン）が一切ない、ステートレスな設計:

- `src/auth/AuthContext.tsx` は、`@react-oauth/google` の `<GoogleLogin>` から受け取ったIDトークンを
  **メモリ上に保持するだけ**（サーバーへの問い合わせなし）。ページをリロードすればサインアウト
  状態に戻り、また `<GoogleLogin>` でサインインし直す。
- 台数調整（`POST /parking-lots/{id}/adjust`）のたびに、保持しているIDトークンをそのまま
  `Authorization: Bearer <IDトークン>` として送る（`src/hooks/useParkingLotAdjust.ts`）。サーバーは
  毎回Googleに再検証する。許可リストという概念はなく、フォーマットが正しいアカウントなら通る。
- 表示用に `AuthContext` 内でIDトークンのペイロードをクライアント側デコードしてメールアドレスを
  取り出しているが、これは表示目的のみで検証には使わない（検証は常にサーバー側で行う）。

サーバー側の検証ロジック・許可リストとの違いの詳細は
[api リポジトリのREADME](https://github.com/NUTFes/tracking-parking-api) を参照。

## License

MIT License. 詳細は [LICENSE](LICENSE) を参照。
