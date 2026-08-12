import { Hono } from 'hono';
import { inertia } from '@hono/inertia';
import { rootView } from './root-view';
import z from 'zod';
import { zValidator } from '@hono/zod-validator';
import { type Todo } from '../app/pages/Todos/Index';

let todos = [
  { id: 1, title: 'todo1', completed: false },
  { id: 2, title: 'todo2', completed: false },
];

const toFieldErros = (
  error: z.core.$ZodError<unknown>
): Record<string, string> => {
  const out: Record<string, string> = {};
  const flat = z.flattenError(error);

  for (const [key, messages] of Object.entries(flat.fieldErrors)) {
    const msgs = messages as string[] | undefined;
    const first = msgs?.[0];
    if (first) out[key] = first;
  }
  return out;
};

const recoverInput = (data: unknown) => {
  const obj = (data ?? {}) as Partial<Todo>;
  return {
    title: typeof obj.title === 'string' ? obj.title : '',
  };
};

const createTodoSchema = z.object({
  title: z.string().trim().min(1, 'タイトルを入力してください'),
});

const todoParamSchema = z.object({
  id: z.coerce.number().int().positive(),
});

const updateTodoSchema = z.object({
  completed: z.boolean(),
});

const app = new Hono();
app.use(inertia({ rootView }));

app.get('/', (c) => {
  return c.render('Todos/Index', { todos });
});

app.post(
  '/todos',
  zValidator('json', createTodoSchema, (result, c) => {
    if (!result.success) {
      return c.render('Todos/Index', {
        todos,
        values: recoverInput(result.data),
        errors: toFieldErros(result.error),
      });
    }
  }),
  async (c) => {
    const nextId =
      todos.reduce((maxId, todo) => Math.max(maxId, todo.id), 0) + 1;
    const { title } = c.req.valid('json');
    todos.push({ id: nextId, title, completed: false });

    return c.redirect('/', 303);
  }
);

app.delete('/todos/:id', zValidator('param', todoParamSchema), (c) => {
  const { id } = c.req.valid('param');
  const index = todos.findIndex((t) => t.id === id);
  if (index === -1) {
    return c.json({ error: 'not found' }, 404);
  }
  todos.splice(index, 1);

  return c.redirect('/', 303);
});

app.put(
  '/todos/:id',
  zValidator('param', todoParamSchema),
  zValidator('json', updateTodoSchema),
  async (c) => {
    const { id } = c.req.valid('param');

    const { completed } = c.req.valid('json');

    const index = todos.findIndex((t) => t.id === id);
    if (index === -1) {
      return c.json({ error: 'not found' }, 404);
    }

    todos[index].completed = completed;

    return c.redirect('/', 303);
  }
);

export default app;
