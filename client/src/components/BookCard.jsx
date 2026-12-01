import { Link } from 'react-router-dom';

export default function BookCard({ book }) {
  const available = book.availableCopies > 0;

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
    </article>
  );
}
