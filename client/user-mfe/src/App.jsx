import { useState } from 'react';
import { Button, useAuth } from '@client/shared';
import './App.css';

function UserApp() {
  const { user, loading: checking, submitting, error, login, register, logout } = useAuth();
  const [isLogin, setIsLogin] = useState(true);
  const [formData, setFormData] = useState({
    email: '',
    password: '',
    name: '',
  });

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (isLogin) {
        await login(formData.email, formData.password);
      } else {
        await register(formData);
      }
    } catch {
      // error string comes from useAuth
    }
  };

  const handleLogout = () => {
    logout();
    setFormData({ email: '', password: '', name: '' });
  };

  if (checking) {
    return (
      <section className="auth-shell">
        <div className="auth-panel auth-panel--loading">
          <div className="pulse-line" />
          <p>Checking session…</p>
        </div>
      </section>
    );
  }

  if (user) {
    const initial = (user.name || user.email || '?').charAt(0).toUpperCase();
    return (
      <section className="auth-shell">
        <header className="auth-header">
          <p className="eyebrow">Account</p>
          <h1>Profile</h1>
          <p className="lede">Signed in and ready to manage your tasks.</p>
        </header>

        <div className="profile-card">
          <div className="avatar" aria-hidden="true">
            {initial}
          </div>
          <div className="profile-meta">
            <h2>{user.name || 'Member'}</h2>
            <p>{user.email}</p>
            {typeof user.todoCount === 'number' && (
              <p>
                {user.todoCount} tasks · {user.completedCount || 0} done
              </p>
            )}
          </div>
          <Button variant="secondary" onClick={handleLogout}>
            Sign out
          </Button>
        </div>
      </section>
    );
  }

  return (
    <section className="auth-shell">
      <header className="auth-header">
        <p className="eyebrow">Welcome</p>
        <h1>{isLogin ? 'Sign in' : 'Create account'}</h1>
        <p className="lede">
          {isLogin
            ? 'Pick up where you left off.'
            : 'Join Clearlist and keep tasks in one calm place.'}
        </p>
      </header>

      <div className="auth-panel">
        <div className="mode-toggle" role="tablist" aria-label="Auth mode">
          <button
            type="button"
            role="tab"
            aria-selected={isLogin}
            className={`mode-toggle__btn${isLogin ? ' is-active' : ''}`}
            onClick={() => setIsLogin(true)}
          >
            Sign in
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={!isLogin}
            className={`mode-toggle__btn${!isLogin ? ' is-active' : ''}`}
            onClick={() => setIsLogin(false)}
          >
            Register
          </button>
        </div>

        <form onSubmit={handleSubmit} className="auth-form">
          {!isLogin && (
            <div className="field">
              <label htmlFor="auth-name">Name</label>
              <input
                id="auth-name"
                type="text"
                placeholder="Your name"
                value={formData.name}
                onChange={(e) =>
                  setFormData({ ...formData, name: e.target.value })
                }
                required
              />
            </div>
          )}
          <div className="field">
            <label htmlFor="auth-email">Email</label>
            <input
              id="auth-email"
              type="email"
              placeholder="you@example.com"
              value={formData.email}
              onChange={(e) =>
                setFormData({ ...formData, email: e.target.value })
              }
              required
            />
          </div>
          <div className="field">
            <label htmlFor="auth-password">Password</label>
            <input
              id="auth-password"
              type="password"
              placeholder="••••••••"
              value={formData.password}
              onChange={(e) =>
                setFormData({ ...formData, password: e.target.value })
              }
              required
            />
          </div>

          {error && (
            <p className="banner banner--error" role="alert">
              {error}
            </p>
          )}

          <Button type="submit" disabled={submitting} className="auth-submit">
            {submitting
              ? isLogin
                ? 'Signing in…'
                : 'Creating…'
              : isLogin
                ? 'Sign in'
                : 'Create account'}
          </Button>
        </form>
      </div>
    </section>
  );
}

export default UserApp;
