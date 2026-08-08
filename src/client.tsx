import { createInertiaApp, ResolvedComponent } from '@inertiajs/react';
import { createRoot } from 'react-dom/client';

createInertiaApp({
  resolve: async (name) => {
    const pages = import.meta.glob<{ default: ResolvedComponent }>(
      '../app/pages/**/*.tsx'
    );
    const page = await pages[`../app/pages/${name}.tsx`]();
    console.log('name', name);
    console.log('keys', Object.keys(pages));
    return page.default;
  },
  setup({ el, App, props }) {
    createRoot(el).render(<App {...props} />);
  },
});
