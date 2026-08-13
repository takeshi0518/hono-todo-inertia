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

| ファイル            | 実行場所 | 役割                                                       |
| ------------------- | -------- | ---------------------------------------------------------- |
| `src/server.ts`     | Worker   | ルーティング。`c.render` にコンポーネント名と props を渡す |
| `src/root-view.tsx` | Worker   | HTML の殻を生成し、page オブジェクトを JSON で埋め込む     |
| `src/client.tsx`    | ブラウザ | コンポーネント名をモジュールに解決し、DOM にマウント       |
| `app/pages/**`      | ブラウザ | props を受け取って描画する                                 |

`src/` にサーバとクライアントのコードが混在している。
実行場所を決めているのはディレクトリではなく、`root-view.tsx` が `<Script src="/src/client.tsx" />` を出力しているかどうか。

## セットアップ

```bash
git clone https://github.com/takeshi0518/hono-todo-inertia.git

cd hono-todo-inertia

npm install

#http://localhost:5173でサーバーが起動
npm run dev
```

## 従来の SPA との違い

### オリジンが 1 つになった

hono-todo はフロントエンドを Cloudflare Pages, API を Cloudflare Workers にデプロイしていたため、
両者は別オリジンだった。ブラウザの Same-Origin Policy により、
API 側で CORS を設定しないとレスポンスを JavaScript から読めない。

そのため hono-todo では以下が必要だった。

- API 側の`CORS_ORIGIN`にフロントの本番 URL を設定
- フロント側の`VITE_API_URL`に API のオリジンを設定
- デプロイ後、URL 確定を待って CORS を設定し再デプロイ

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

### 成功と失敗が同じ経路を通ること

hono-todo では成功したときにはデータを返し、失敗したときはエラーを投げる。
しかし Inertia 版では**成功したときも失敗したときも同じ経路を辿る**。

```typescript
//従来のSPA

export async function addTodo(title: string): Promise<Todo> {
  const response = await fetch(`${url}/todos`, { ... });

  if (!response.ok) {
    throw new Error(`todoの登録に失敗しました: ${response.status}`)
  }

  return response.json();
}

const createTodo = async (title: string) => {
  try {
    const newTodo = await addTodo(title);
    setTodos((prev) => [...prev, newTodo])
  } catch (err) {
    console.error(err);
    setSubmitError('todoの登録に失敗しました');
  } finally { ... }
}

```

従来の SPA では成功すると`response.json()`が返り、失敗ならエラーオブジェクトが投げられる。
これは別々のルートであり、クライアント側で分岐が必要。

```typescript
//Inertia版

app.get('/', (c) => {
  return c.render('Todos/Index', { todos });
});

app.post('/todos', zValidator('json', createTodoSchema, (result, c) => {
  if (!result.success) {
      return c.render('Todos/Index', {
        todos,
        errors: toFieldErrors(result.error),
      });
    }
}),
(c) => {
  ...
  return c.redirect('/', 303);
 }
);

```

Inertia 版では成功も失敗も`c.render()`を実行して「次に表示すべき画面」を返している。

```bash
成功: POST → 303 → GET / →c.render('Todos/Index', { todos })
失敗:                POST → c.render('Todos/Index', { todos, errors })
```

このように並べると、失敗はリダイレクトを省略しているだけで、最後に返るものは同じ形。
なぜ失敗時にリダイレクトされないのかというと、リダイレクトすると`errors`が消えてしまう。
`GET /`は`errors`を知らないので直接`c.render`する。

ではなぜ同じ経路にできるのか。
それは Inertia 版では状態の真実がサーバーにしかないから。サーバーは常に「いま表示すべき画面」を知っているので、成功時でも失敗時でも同じ形で返すことができる。
従来の SPA では、サーバーは DB という真実を持つ一方で、クライアントもそのコピーを保持し、最新に保つ責任を負っていた。だからサーバーは「なにが起きたのか」だけを伝えればよく、画面をどうするかはクライアントが決めていた。

### エラーはステータスコードではなく props で運ぶ

Inertia のクライアントは page object 以外を受け取れない。`c.json({ error }, 400)` を返すと
「All Inertia requests must receive a valid Inertia response」というモーダルが表示され、
画面が使えなくなる。そのため全てのエラーを `c.render` で返している。

エラーは性質で 3 つに分けた。

| 種類                           | 例                  | 扱い                              |
| ------------------------------ | ------------------- | --------------------------------- |
| ユーザーが対処できる           | フォームの入力ミス  | `errors` props でフォーム下に表示 |
| 対処できないが伝える価値がある | 対象が既に削除済み  | `flash` props で画面上部に表示    |
| 対処できず伝える価値もない     | 不正な id、不正な型 | `console.warn` のみ               |

3 つ目を表示しないのは、UI 経由では発生せず、URL の直接アクセスかバグでしか起きないため。
ユーザーに見せても対処できず、混乱を招く。

hono-todo では全て 400/404 + JSON で返し、クライアントの `res.ok` 判定と `setError` で表示していた。
ステータスコードによる分岐が不要になった一方、エラーの形は自分で設計する必要がある。

## スコープ外

比較検証を目的としているため、以下は意図的に実装していない。

- **D1 への接続** — データは配列で保持している。永続化層の違いは Inertia と無関係で、hono-todo 側で既に検証済みのため
- **デプロイ** — ローカルでの動作確認までを範囲とした
- **認証** — 別オリジン構成との差（`SameSite` の選択肢など）が出る領域だが、今回は未検証
