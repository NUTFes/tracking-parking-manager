# Tracking-Parking — Web (tracking-parking-web)

React + Vite + MUI 製の公開ビューア。各駐車場の空き台数を5秒ごとに自動更新して表示するだけの
画面で、ログインや操作系エンドポイントは一切持たない（登録・編集・削除などの操作は
[admin-web](https://github.com/NUTFes/tracking-parking-admin-web) の担当）。

[tracking-parking-center](https://github.com/NUTFes/tracking-parking-center) から
`services/web` としてcloneして使う想定（プロジェクト全体のセットアップ手順はそちらを参照）。

## フロントエンド開発

```bash
cp .env.example .env   # VITE_API_BASE_URL（既定: http://localhost:8000）
npm install
npm run dev      # http://localhost:5173
npm run build    # 型チェック + 本番ビルド
```

`admin-web` とは別々の Vite プロジェクトで、`src/api` 配下のAPIクライアントなどのコードは
意図的に重複させている（2画面だけの規模でモノレポの共有パッケージ化をするほどではないため）。
API のレスポンス型を変更した場合は `admin-web` 側にも反映すること。

## License

MIT License. 詳細は [LICENSE](LICENSE) を参照。
