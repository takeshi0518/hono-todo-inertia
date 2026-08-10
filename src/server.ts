import { Hono } from 'hono';
import { inertia } from '@hono/inertia';
import { rootView } from './root-view';

let todos = [
  { id: 1, title: 'todo1', completed: false },
  { id: 2, title: 'todo2', completed: false },
];

const app = new Hono();
app.use(inertia({ rootView }));

app.get('/', (c) => {
  return c.render('Todos/Index', { todos });
});

app.post('/todos', async (c) => {
  const nextId = todos.reduce((maxId, todo) => Math.max(maxId, todo.id), 0) + 1;
  const { title } = await c.req.json();
  todos.push({ id: nextId, title, completed: false });
  return c.redirect('/', 303);
});

app.delete('/todos/:id', (c) => {
  const raw = c.req.param('id');
  const id = Number(raw);
  if (!Number.isInteger(id)) {
    return c.json({ error: 'id must be an integer' }, 400);
  }

  if (id < 1) {
    return c.json({ error: 'id must be positive' }, 400);
  }

  const index = todos.findIndex((t) => t.id === id);
  if (index === -1) {
    return c.json({ error: 'not found' }, 404);
  }
  todos.splice(index, 1);

  return c.redirect('/', 303);
});

app.put('/todos/:id', async (c) => {
  const raw = c.req.param('id');
  const id = Number(raw);
  if (!Number.isInteger(id)) {
    return c.json({ error: 'id must be an integer' }, 400);
  }

  if (id < 1) {
    return c.json({ error: 'id must be positive' }, 400);
  }

  const { completed } = await c.req.json();

  const index = todos.findIndex((t) => t.id === id);
  if (index === -1) {
    return c.json({ error: 'not found' }, 404);
  }

  todos[index].completed = completed;

  return c.redirect('/', 303);
});

export default app;
