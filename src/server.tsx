import { Hono } from 'hono';
import { inertia } from '@hono/inertia';
import { rootView } from './root-view';

const todos = [
  { id: 1, title: 'todo1', completed: false },
  { id: 2, title: 'todo2', completed: false },
];

const app = new Hono();
app.use(inertia({ rootView }));

app.get('/', (c) => {
  return c.render('Todos/Index', { todos });
});

export default app;
