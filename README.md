# hono-todo-inertia

SPA + REST API 構成で作った hono-todo を、Inertia.js アーキテクチャで再実装したプロジェクト。
言語・インフラ・機能を揃え、アーキテクチャだけを変えることで、それぞれのトレードオフを確認することを目的としている。

## 技術スタック

**サーバー(Cloudflare Workers)**

- TypeScript / Hono 4.13
- @hono/inertia 0.7.0

**クライアント**

- TypeScript / React19
- @inertiajs/react 3.6

**ビルド**

- Vite8 / @cloudfare/vite-plugin
- wrangler

## 構成

## 構成

| ファイル            | 実行場所 | 役割                                                       |
| ------------------- | -------- | ---------------------------------------------------------- |
| `src/server.tsx`    | Worker   | ルーティング。`c.render` にコンポーネント名と props を渡す |
| `src/root-view.tsx` | Worker   | HTML の殻を生成し、page オブジェクトを JSON で埋め込む     |
| `src/client.tsx`    | ブラウザ | コンポーネント名をモジュールに解決し、DOM にマウント       |
| `app/pages/**`      | ブラウザ | props を受け取って描画する                                 |

`src/` にサーバとクライアントのコードが混在している。
実行場所を決めているのはディレクトリではなく、`root-view.tsx` が `<Script src="/src/client.tsx" />` を出力しているかどうか。

## 従来の SPA との違い

### オリジンが 1 つになった

hono-todo はフロントエンドを Cloudflare Pages, API を Cloudflare Workers にデプロイしていたため、
両者は別オリジンだった。ブラウザの Same-Origin Policy により、
API 側で CORS を設定しないとレスポンスを JavaScript から読めない。

そのため hono-todo では以下が必要だった。

- API 側の`CORS_ORIGIN`にフロントの本番 URL を設定
- フロント側の`VITE_API_URL`に API のオリジンを設定
- デプロイ後、URL 確定を持って CORS を設定し再デプロイ

Inertia 版はサーバーが HTML も API も返すため、オリジンが 1 つになり、上記がすべて不要だった。

### ページコンポーネントに`useState`も`fetch`も無い


