import { useEffect, useReducer, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { useReadingList } from '../context/ReadingListContext.jsx';

const TOKEN_KEY = 'token';

export default function Navbar() {
  const { items, removeBook, clearList, signOut } = useReadingList();
  const navigate = useNavigate();
  const location = useLocation();
  const [panelOpen, setPanelOpen] = useState(false);
  const [, refresh] = useReducer((tick) => tick + 1, 0);

  const count = items.length; // the number shown on the Reading list button
  const loggedIn = Boolean(localStorage.getItem(TOKEN_KEY));

  // Close the panel when the visitor moves to another page.
  // This also re-renders the navbar after login, so the token is read again.
  useEffect(() => {
    setPanelOpen(false);
  }, [location.pathname]);

  // Another browser tab may log in or out, so re-read the token when storage changes
  useEffect(() => {
    window.addEventListener('storage', refresh);
    return () => window.removeEventListener('storage', refresh);
  }, []);

  function handleLogout() {
    localStorage.removeItem(TOKEN_KEY);
    signOut(); // switches back to the guest's reading list
    refresh();
    navigate('/');
  }

  return (
    <header className="navbar">
      <Link to="/" className="brand">
        Library Catalog
      </Link>

      <nav className="nav-links" aria-label="Main">
        <NavLink to="/" end>
          Catalog
        </NavLink>
        <NavLink to="/book-space">Book a space</NavLink>
      </nav>

      <div className="nav-actions">
        <button
          type="button"
          className="list-button"
          aria-expanded={panelOpen}
          aria-controls="reading-list-panel"
          onClick={() => setPanelOpen((open) => !open)}
        >
          Reading list <span className="count">{count}</span>
        </button>
        {loggedIn ? (
          <button type="button" className="link-button" onClick={handleLogout}>
            Log out
          </button>
        ) : (
          <>
            <Link to="/login">Log in</Link>
            <Link to="/register">Register</Link>
          </>
        )}
      </div>

      {panelOpen && (
        <section id="reading-list-panel" className="panel" aria-label="Reading list">
          {items.length === 0 ? (
            <p className="form-note">Your reading list is empty. Add books from the catalog.</p>
          ) : (
            <>
              <ul>
                {items.map((book) => (
                  <li key={book.id}>
                    <Link to={`/books/${book.id}`}>{book.title}</Link>
                    <span className="form-note">by {book.author}</span>
                    <button
                      type="button"
                      className="link-button"
                      onClick={() => removeBook(book.id)}
                      aria-label={`Remove ${book.title} from the reading list`}
                    >
                      Remove
                    </button>
                  </li>
                ))}
              </ul>
              <button type="button" className="link-button" onClick={clearList}>
                Clear list
              </button>
            </>
          )}
        </section>
      )}
    </header>
  );
}
