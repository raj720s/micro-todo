import { useState, useEffect } from 'react';
import { apiClient, Button, useAuth } from '@client/shared';
import './App.css';

function TodoApp() {
  const { user, loading: authLoading } = useAuth();
  const [todos, setTodos] = useState([]);
  const [newTodo, setNewTodo] = useState({ title: '', description: '' });
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [filter, setFilter] = useState('all');

  useEffect(() => {
    if (!authLoading && user) {
      fetchTodos();
    }
  }, [authLoading, user]);

  const fetchTodos = async () => {
    setLoading(true);
    setError('');
    try {
      const response = await apiClient.get('/api/todos');
      setTodos(Array.isArray(response.data) ? response.data : []);
    } catch (err) {
      console.error('Failed to fetch todos:', err);
      setError('Could not load todos. Check that the API is running.');
    } finally {
      setLoading(false);
    }
  };

  const createTodo = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      const response = await apiClient.post('/api/todos', newTodo);
      setTodos([response.data, ...todos]);
      setNewTodo({ title: '', description: '' });
    } catch (err) {
      console.error('Failed to create todo:', err);
      setError('Could not add that todo. Try again.');
    } finally {
      setSaving(false);
    }
  };

  const toggleTodo = async (id, completed) => {
    try {
      const response = await apiClient.put(`/api/todos/${id}`, {
        completed: !completed,
      });
      setTodos(todos.map((todo) => (todo.id === id ? response.data : todo)));
    } catch (err) {
      console.error('Failed to update todo:', err);
      setError('Could not update that todo.');
    }
  };

  const deleteTodo = async (id) => {
    try {
      await apiClient.delete(`/api/todos/${id}`);
      setTodos(todos.filter((todo) => todo.id !== id));
    } catch (err) {
      console.error('Failed to delete todo:', err);
      setError('Could not delete that todo.');
    }
  };

  const visible = todos.filter((todo) => {
    if (filter === 'open') return !todo.completed;
    if (filter === 'done') return todo.completed;
    return true;
  });

  const openCount = todos.filter((t) => !t.completed).length;
  const doneCount = todos.length - openCount;

  if (authLoading) {
    return (
      <section className="todo-app">
        <div className="todo-empty">
          <div className="pulse-line" />
          <p>Checking session…</p>
        </div>
      </section>
    );
  }

  if (!user) {
    return (
      <section className="todo-app">
        <header className="todo-header">
          <div>
            <p className="eyebrow">Your day</p>
            <h1>Tasks</h1>
            <p className="lede">Sign in to load and manage your todos.</p>
          </div>
        </header>
        <div className="todo-empty">
          <div className="empty-mark" aria-hidden="true" />
          <h2>Account required</h2>
          <p>Open Account to sign in or register, then come back here.</p>
        </div>
      </section>
    );
  }

  return (
    <section className="todo-app">
      <header className="todo-header">
        <div>
          <p className="eyebrow">Your day</p>
          <h1>Tasks</h1>
          <p className="lede">Capture what matters, finish what you start.</p>
        </div>
        <div className="todo-stats" aria-live="polite">
          <div className="stat">
            <span className="stat__value">{openCount}</span>
            <span className="stat__label">Open</span>
          </div>
          <div className="stat">
            <span className="stat__value">{doneCount}</span>
            <span className="stat__label">Done</span>
          </div>
        </div>
      </header>

      <form onSubmit={createTodo} className="todo-composer">
        <div className="field">
          <label htmlFor="todo-title">Title</label>
          <input
            id="todo-title"
            type="text"
            placeholder="What needs doing?"
            value={newTodo.title}
            onChange={(e) => setNewTodo({ ...newTodo, title: e.target.value })}
            required
          />
        </div>
        <div className="field">
          <label htmlFor="todo-desc">Notes</label>
          <input
            id="todo-desc"
            type="text"
            placeholder="Optional details"
            value={newTodo.description}
            onChange={(e) =>
              setNewTodo({ ...newTodo, description: e.target.value })
            }
          />
        </div>
        <Button type="submit" disabled={saving} className="composer-submit">
          {saving ? 'Adding…' : 'Add task'}
        </Button>
      </form>

      {error && (
        <p className="banner banner--error" role="alert">
          {error}
        </p>
      )}

      <div className="filter-row" role="tablist" aria-label="Filter todos">
        {[
          { id: 'all', label: 'All' },
          { id: 'open', label: 'Open' },
          { id: 'done', label: 'Done' },
        ].map((item) => (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={filter === item.id}
            className={`filter-chip${filter === item.id ? ' is-active' : ''}`}
            onClick={() => setFilter(item.id)}
          >
            {item.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="todo-empty">
          <div className="pulse-line" />
          <p>Loading tasks…</p>
        </div>
      ) : visible.length === 0 ? (
        <div className="todo-empty">
          <div className="empty-mark" aria-hidden="true" />
          <h2>Nothing here yet</h2>
          <p>
            {filter === 'all'
              ? 'Add your first task above to get going.'
              : 'No tasks match this filter.'}
          </p>
        </div>
      ) : (
        <ul className="todo-list">
          {visible.map((todo, index) => (
            <li
              key={todo.id}
              className={`todo-item${todo.completed ? ' is-done' : ''}`}
              style={{ animationDelay: `${index * 40}ms` }}
            >
              <button
                type="button"
                className="check"
                aria-label={todo.completed ? 'Mark incomplete' : 'Mark complete'}
                onClick={() => toggleTodo(todo.id, todo.completed)}
              >
                <span className="check__dot" />
              </button>
              <div className="todo-body">
                <h3>{todo.title}</h3>
                {todo.description ? <p>{todo.description}</p> : null}
              </div>
              <div className="todo-actions">
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => toggleTodo(todo.id, todo.completed)}
                >
                  {todo.completed ? 'Undo' : 'Done'}
                </Button>
                <Button
                  variant="danger"
                  size="sm"
                  onClick={() => deleteTodo(todo.id)}
                >
                  Delete
                </Button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

export default TodoApp;
