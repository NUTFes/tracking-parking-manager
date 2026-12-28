# Tracking-Parking — Manager (tracking-parking-manager)

React + Vite + MUI 製の駐車場管理者向けコンソール。実行委員の`NN.x.姓.nutfes@gmail.com`形式の
Googleアカウントでサインインしないと何も表示されない（`admin-web`と同様、未ログインでは
コンテンツ非表示）。サインイン後は各駐車場の現在台数を1台単位で手動増減できる（承認リストは
不要、フォーマットが正しいアカウントであれば誰でも）。

お客さん向けの閲覧専用画面は [web](https://github.com/NUTFes/tracking-parking-web)（ログイン不要、
READONLY）が別サービスとして担当。駐車場・デバイスの登録やリセットなど、より強い操作権限が
要る機能は [admin-web](https://github.com/NUTFes/tracking-parking-admin-web) の担当。

[tracking-parking-center](https://github.com/NUTFes/tracking-parking-center) から
`services/manager` としてcloneして使う想定（プロジェクト全体のセットアップ手順はそちらを参照）。

## フロントエンド開発

```bash
npm install
npm run dev -- --port 5175   # vite.config.tsのデフォルト5173との混同に注意し--portを指定
npm run build                 # 型チェック + 本番ビルド
```

`web`・`admin-web` とは別々の Vite プロジェクトで、`src/api` 配下のAPIクライアントなどのコードは
意図的に重複させている（3画面だけの規模でモノレポの共有パッケージ化をするほどではないため）。
API のレスポンス型を変更した場合は他の2つにも反映すること。

## 認証（クライアント側の実装）

`admin-web` とは認証の作りが根本的に異なる。ここにはサーバー側セッション（アクセストークン・
リフレッシュトークン）が一切ない、ステートレスな設計:

- `App.tsx` がGate役: `useAuth()`の`user`が`null`なら`LoginForm`（Google Sign-Inボタンのみの
  画面）、あればサインイン済み前提の`Dashboard`を表示する。ページをリロードすればサインアウト
  状態に戻り、また`LoginForm`からサインインし直す（永続化しない）。
- `src/auth/AuthContext.tsx` は、`@react-oauth/google` の `<GoogleLogin>` から受け取ったIDトークンを
  **メモリ上に保持するだけ**（サーバーへの問い合わせなし）。
- 台数調整（`POST /parking-lots/{id}/adjust`）のたびに、保持しているIDトークンをそのまま
  `Authorization: Bearer <IDトークン>` として送る（`src/hooks/useParkingLotAdjust.ts`）。サーバーは
  毎回Googleに再検証する。許可リストという概念はなく、フォーマットが正しいアカウントなら通る。
- 表示用に `AuthContext` 内でIDトークンのペイロードをクライアント側デコードしてメールアドレスを
  取り出しているが、これは表示目的のみで検証には使わない（検証は常にサーバー側で行う）。

### 共通認証（Keycloak）でのサインイン

ビルド時に `VITE_KC_PUBLIC_URL`（KeycloakのURL）を設定すると、サインインがNUTMEG共通認証基盤
（Keycloak）に切り替わる。未設定なら上の説明のとおりに動く。APIの `KC_PUBLIC_URL` と同時に切り替えること。

- `src/auth/keycloak.ts` が [keycloak-js](https://www.keycloak.org/securing-apps/javascript-adapter) を
  まとめて扱う。未設定なら `keycloakLogin` が `null` になり、他のファイルはそれで処理を分ける。
- トークンは今までどおりメモリ上にのみ保持する。ページを開いたときにKeycloakのログイン状態を確かめ、
  ログイン済みならそのまま使える（リロードしてもサインアウトしない）。確認には見えないiframe
  （`public/silent-check-sso.html`）を使い、サードパーティCookieを使えないブラウザでは代わりに
  Keycloakへ一度移動して戻ってくる。
- 台数調整のたびに、期限の近いIDトークンを更新してから送る。更新を拒否されたら（他のプロダクトでの
  サインアウト、アカウントの無効化など）`LoginForm` に戻る。Keycloakに届かないだけなら、サインインした
  まま理由を表示する。
- サインアウトするとKeycloakからもログアウトするので、他のNUTFesのプロダクトも使えなくなる。
- KeycloakのクライアントIDは `trapa-manager`。戻り先のURLとして、公開URLの `/` と
  `/silent-check-sso.html` の2つを登録しておく（完全一致で比べられる）。

サーバー側の検証ロジック・許可リストとの違いの詳細は
[api リポジトリのREADME](https://github.com/NUTFes/tracking-parking-api) を参照。

## License

MIT License. 詳細は [LICENSE](LICENSE) を参照。
