import { Link } from 'react-router-dom';
import { useReadingList } from '../context/ReadingListContext.jsx';

export default function BookCard({ book }) {
  const { hasBook, addBook, removeBook } = useReadingList();
  const available = book.availableCopies > 0;
  const inList = hasBook(book.id);

  return (
    <article className="card">
      <Link to={`/books/${book.id}`} className="card-link">
        {book.coverImage ? (
          <img
            className="cover"
            src={book.coverImage}
            alt={`Cover of ${book.title}`}
            loading="lazy"
          />
        ) : (
          <div className="cover placeholder" aria-hidden="true">
            {book.title.charAt(0)}
          </div>
        )}
        <div className="card-body">
          <h3 className="card-title">{book.title}</h3>
          <p className="card-author">{book.author}</p>
          <p className="card-meta">
            {book.genre && <span className="badge">{book.genre.name}</span>}
            <span className={available ? 'stock in' : 'stock out'}>
              {available ? `${book.availableCopies} available` : 'All copies out'}
            </span>
          </p>
        </div>
      </Link>
      <div className="card-actions">
        <button
          type="button"
          className={inList ? 'btn small secondary' : 'btn small'}
          onClick={() => (inList ? removeBook(book.id) : addBook(book))}
        >
          {inList ? 'Remove from reading list' : 'Add to reading list'}
        </button>
      </div>
    </article>
  );
}
