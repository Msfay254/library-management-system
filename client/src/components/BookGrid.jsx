import { useEffect, useMemo, useState } from 'react';
import BookCard from './BookCard.jsx';

const API_URL = import.meta.env.VITE_API_URL;

// A grey placeholder shaped like a BookCard, shown while books are loading
function SkeletonCard() {
  return (
    <article className="card" aria-hidden="true">
      <div className="cover skeleton" />
      <div className="card-body">
        <div className="line skeleton" style={{ width: '80%' }} />
        <div className="line skeleton" style={{ width: '55%' }} />
        <div className="line skeleton" style={{ width: '35%' }} />
      </div>
    </article>
  );
}

function describeError(error) {
  // fetch() throws a TypeError when the server cannot be reached at all
  return error instanceof TypeError
    ? 'Could not reach the library server. Check that the API is running.'
    : error.message;
}

export default function BookGrid({ genreId, search, sort }) {
  const [books, setBooks] = useState([]);
  const [status, setStatus] = useState('loading'); // 'loading' | 'error' | 'success'
  const [errorMessage, setErrorMessage] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    const controller = new AbortController();

    // Build ?limit=100&genreId=...&search=... from the current filters.
    // 100 is the largest page the API allows.
    const params = new URLSearchParams({ limit: '100' });
    if (genreId) params.set('genreId', genreId);
    if (search) params.set('search', search);

    setStatus('loading');
    fetch(`${API_URL}/books?${params}`, { signal: controller.signal })
      .then((response) => {
        if (!response.ok) {
          throw new Error(`The server answered ${response.status}`);
        }
        return response.json();
      })
      .then((body) => {
        setBooks(body.data);
        setStatus('success');
      })
      .catch((error) => {
        if (error.name === 'AbortError') return; // a newer request replaced this one
        setErrorMessage(describeError(error));
        setStatus('error');
      });

    // If the filters change again, cancel the request that is still running
    return () => controller.abort();
  }, [genreId, search, reloadKey]);

  const sortedBooks = useMemo(
    () => [...books].sort((a, b) => a[sort].localeCompare(b[sort])),
    [books, sort],
  );

  if (status === 'loading') {
    return (
      <div role="status" aria-busy="true">
        <p className="sr-only">Loading books…</p>
        <div className="grid">
          {Array.from({ length: 8 }, (_, index) => (
            <SkeletonCard key={index} />
          ))}
        </div>
      </div>
    );
  }

  if (status === 'error') {
    return (
      <div className="state error" role="alert">
        <h2>Something went wrong</h2>
        <p>{errorMessage}</p>
        <button type="button" onClick={() => setReloadKey((key) => key + 1)}>
          Try again
        </button>
      </div>
    );
  }

  if (sortedBooks.length === 0) {
    return (
      <div className="state">
        <h2>No books found</h2>
        <p>Try a different search or choose another genre.</p>
      </div>
    );
  }

  return (
    <div className="grid">
      {sortedBooks.map((book) => (
        <BookCard key={book.id} book={book} />
      ))}
    </div>
  );
}
