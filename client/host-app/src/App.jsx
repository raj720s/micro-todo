import { BrowserRouter, Routes, Route, NavLink } from 'react-router-dom';
import { lazy, Suspense } from 'react';
import { useAuth } from '@client/shared';
import './App.css';

const TodoMFE = lazy(() => import('todo/App'));
const UserMFE = lazy(() => import('auth/App'));

function PageLoader() {
  return (
    <div className="page-loader" role="status" aria-live="polite">
      <div className="loader-ring" aria-hidden="true" />
      <span>Loading…</span>
    </div>
  );
}

function App() {
  const { user } = useAuth();

  return (
    <BrowserRouter>
      <div className="app-shell">
        <header className="topbar">
          <div className="topbar__inner">
            <NavLink to="/" className="brand" end>
              Clear<span className="brand__mark">list</span>
            </NavLink>
            <nav className="nav-links" aria-label="Primary">
              <NavLink
                to="/todos"
                className={({ isActive }) =>
                  `nav-link${isActive ? ' nav-link--active' : ''}`
                }
              >
                Todos
              </NavLink>
              <NavLink
                to="/profile"
                className={({ isActive }) =>
                  `nav-link${isActive ? ' nav-link--active' : ''}`
                }
              >
                {user ? user.name || 'Account' : 'Account'}
              </NavLink>
            </nav>
          </div>
        </header>

        <main className="page">
          <Suspense fallback={<PageLoader />}>
            <Routes>
              <Route path="/" element={<TodoMFE />} />
              <Route path="/todos" element={<TodoMFE />} />
              <Route path="/profile" element={<UserMFE />} />
            </Routes>
          </Suspense>
        </main>
      </div>
    </BrowserRouter>
  );
}

export default App;
