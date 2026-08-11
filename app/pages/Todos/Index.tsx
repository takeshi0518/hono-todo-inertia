import { useState } from 'react';
import { router } from '@inertiajs/react';

type Todo = { id: number; title: string; completed: boolean };

export default function Index({ todos }: { todos: Todo[] }) {
  const [todoContent, setTodoContent] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    router.post('/todos', { title: todoContent });
  };

  return (
    <>
      <form onSubmit={handleSubmit}>
        <div>
          <input
            type="text"
            value={todoContent}
            onChange={(e) => setTodoContent(e.target.value)}
            placeholder="タスクを入力してください"
          />
          <button type="submit">送信</button>
        </div>
      </form>
      <ul>
        {todos.map((t) => (
          <li key={t.id} className='text-amber-300'>
            <input
              type="checkbox"
              checked={t.completed}
              onChange={() =>
                router.put(`/todos/${t.id}`, {
                  completed: !t.completed,
                })
              }
            />
            {t.title}
            <button
              type="button"
              onClick={() => router.delete(`/todos/${t.id}`)}
            >
              削除
            </button>
          </li>
        ))}
      </ul>
    </>
  );
}
