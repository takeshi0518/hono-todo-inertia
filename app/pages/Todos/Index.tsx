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
          <li key={t.id}>{t.title}</li>
        ))}
      </ul>
    </>
  );
}
