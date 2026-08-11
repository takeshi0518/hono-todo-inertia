import { type RootView, type PageObject, serializePage } from '@hono/inertia';
import { renderToString } from 'react-dom/server';
import { Link, Script, ViteClient } from 'vite-ssr-components/react';

const Document = ({ page }: { page: PageObject }) => (
  <html lang="ja">
    <head>
      <meta charSet="utf-8" />
      <meta name="viewport" content="width=device-width, initial-scale=1" />
      <title>hono-todo-inertia</title>
      <Link href="/src/style.css" rel="stylesheet" />
      <ViteClient />
      <Script src="/src/client.tsx" />
    </head>
    <body>
      <script
        data-page="app"
        type="application/json"
        dangerouslySetInnerHTML={{ __html: serializePage(page) }}
      />
      <div id="app" />
    </body>
  </html>
);

export const rootView: RootView = (page) =>
  `<!DOCTYPE html>` + renderToString(<Document page={page} />);
