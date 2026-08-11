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

hono-todo では`todos`の状態をクライアントで持っていた。
そのため作成・更新・削除のたびに、サーバーへのリクエストとは別に、
手元の配列を最新の状態に直す作業が必要だった。

```typescript
const res = await fetch ('/todos', { method: 'POST', ... });
const newTodo = await res.json();
setTodos([...todos, newTodo]); //手元の配列を最新状態に更新
```

Inertia 版ではこの作業がありません。

```tsx
router.post('/todos', { title: todoContent });
```

これだけで一覧が更新されます。

理由は最新状態がサーバーにしかないためです。
更新系のリクエストはデータを返さず 303 リダイレクトを返し、
Inertia がそれを追跡して`GET /`を投げ、サーバーが更新後の全件で`c.render`する。
Network タブでは 1 回の操作につき「更新系リクエスト → `GET /`」の 2 本が飛びます。

2 本目のレスポンスは HTML ではなく PageObject の JSON で、`props.todos`に更新後の全件が入っている。

```json
{ "component": "Todos/Index", "props": { "todos": [ ... ] }, "url": "/", "version": null }
```

クライアントは差分ではなくて完成品を受け取るため、
既存の配列とどう混ぜるかを考える必要がない。
