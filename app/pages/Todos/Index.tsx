import { useState } from 'react';
import { router } from '@inertiajs/react';

export type Todo = { id: number; title: string; completed: boolean };

export default function Index({
  todos,
  errors,
  flash,
}: {
  todos: Todo[];
  errors?: Record<string, string>;
  flash?: string;
}) {
  const [todoContent, setTodoContent] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    router.post('/todos', { title: todoContent });
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="w-full border-b border-gray-200 bg-white px-4 py-3">
        <span className="text-lg font-bold text-blue-600">
          Hono Todo Inertia
        </span>
      </header>
      <div className="mx-auto max-w-md px-4 py-8">
        {flash && (
          <div className="mb-4 rounded-md bg-yellow-50 px-3 py-2 text-sm text-yellow-800">
            {flash}
          </div>
        )}
        <form onSubmit={handleSubmit}>
          <div className="flex gap-2">
            <input
              type="text"
              value={todoContent}
              onChange={(e) => setTodoContent(e.target.value)}
              placeholder="タスクを入力してください"
              className="flex-1 rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
            />
            <button
              type="submit"
              className="rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white disabled:opacity-50"
            >
              送信
            </button>
          </div>
          {errors?.title && (
            <p className="mt-1 text-sm text-red-600">{errors.title}</p>
          )}
        </form>
        <div className="mt-4">
          <ul className="flex flex-col gap-2">
            {todos.map((t) => (
              <li
                key={t.id}
                className="flex items-center gap-2 rounded-md border border-gray-200 px-3 py-2"
              >
                <input
                  type="checkbox"
                  checked={t.completed}
                  onChange={() =>
                    router.put(`/todos/${t.id}`, {
                      completed: !t.completed,
                    })
                  }
                  className="accent-blue-600"
                />
                <span
                  className={
                    t.completed
                      ? 'flex-1 text-sm text-gray-400 line-through'
                      : 'flex-1 text-sm text-gray-900'
                  }
                >
                  {t.title}
                </span>
                <button
                  type="button"
                  onClick={() => router.delete(`/todos/${t.id}`)}
                  className="rounded-md px-2 py-1 text-sm text-red-600"
                >
                  削除
                </button>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
