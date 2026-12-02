import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useReadingList } from '../context/ReadingListContext.jsx';

const API_URL = import.meta.env.VITE_API_URL;

function describeError(error) {
  return error instanceof TypeError
    ? 'Could not reach the library server. Check that the API is running.'
    : error.message;
}

export default function BookDetail() {
  const { id } = useParams();
  const { hasBook, addBook, removeBook } = useReadingList();
  const [book, setBook] = useState(null);
  const [status, setStatus] = useState('loading'); // 'loading' | 'error' | 'notfound' | 'success'
  const [errorMessage, setErrorMessage] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    setStatus('loading');

    fetch(`${API_URL}/books/${id}`, { signal: controller.signal })
      .then((response) => {
        // 404: no such book. 400: the id was not a number.
        if (response.status === 404 || response.status === 400) {
          setStatus('notfound');
          return null;
        }
        if (!response.ok) {
          throw new Error(`The server answered ${response.status}`);
        }
        return response.json();
      })
      .then((data) => {
        if (data) {
          setBook(data);
          setStatus('success');
        }
      })
      .catch((error) => {
        if (error.name === 'AbortError') return;
        setErrorMessage(describeError(error));
        setStatus('error');
      });

    return () => controller.abort();
  }, [id, reloadKey]);

  if (status === 'loading') {
    return (
      <p role="status" className="state">
        Loading book details…
      </p>
    );
  }

  if (status === 'notfound') {
    return (
      <div className="state">
        <h2>Book not found</h2>
        <p>There is no book with the id “{id}”.</p>
        <Link to="/">Back to the catalog</Link>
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

  const inList = hasBook(book.id);

  return (
    <article>
      <Link to="/" className="back">
        ← Back to the catalog
      </Link>
      <div className="detail">
        {book.coverImage ? (
          <img className="cover" src={book.coverImage} alt={`Cover of ${book.title}`} />
        ) : (
          <div className="cover placeholder" aria-hidden="true">
            {book.title.charAt(0)}
          </div>
        )}
        <div>
          <h1>{book.title}</h1>
          <p className="card-author">by {book.author}</p>
          {book.genre && <span className="badge">{book.genre.name}</span>}
          <p>{book.description}</p>
          <dl className="facts">
            <dt>ISBN</dt>
            <dd>{book.isbn}</dd>
            <dt>Availability</dt>
            <dd>
              {book.availableCopies} of {book.totalCopies} copies available
            </dd>
            <dt>Added</dt>
            <dd>{new Date(book.createdAt).toLocaleDateString()}</dd>
          </dl>
          <button
            type="button"
            className={inList ? 'btn secondary' : 'btn'}
            onClick={() => (inList ? removeBook(book.id) : addBook(book))}
          >
            {inList ? 'Remove from reading list' : 'Add to reading list'}
          </button>
        </div>
      </div>
    </article>
  );
}
