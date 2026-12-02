import { useEffect, useState } from 'react';
import BookGrid from '../components/BookGrid.jsx';
import SearchBar from '../components/SearchBar.jsx';

const API_URL = import.meta.env.VITE_API_URL;

// The genre filter: a <select> whose options come from GET /genres.
// It is defined in this file so HomePage depends on no other unlisted file.
function GenreFilter({ value, onChange }) {
  const [genres, setGenres] = useState([]);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    fetch(`${API_URL}/genres`, { signal: controller.signal })
      .then((response) => {
        if (!response.ok) {
          throw new Error(`The server answered ${response.status}`);
        }
        return response.json();
      })
      .then(setGenres)
      .catch((error) => {
        if (error.name !== 'AbortError') {
          setFailed(true);
        }
      });
    return () => controller.abort();
  }, []);

  return (
    <label className="field">
      <span>Genre</span>
      <select
        value={value}
        onChange={(event) => onChange(event.target.value)}
        disabled={failed}
      >
        <option value="">All genres</option>
        {genres.map((genre) => (
          <option key={genre.id} value={genre.id}>
            {genre.name}
          </option>
        ))}
      </select>
      {failed && <small className="hint">Genres could not be loaded.</small>}
    </label>
  );
}

export default function HomePage() {
  // The shared filter state: the controls change it, the grid reads it
  const [genreId, setGenreId] = useState('');
  const [search, setSearch] = useState('');
  const [sort, setSort] = useState('title');

  return (
    <section>
      <h1>Browse the catalog</h1>
      <div className="controls">
        <SearchBar onSearch={setSearch} />
        <GenreFilter value={genreId} onChange={setGenreId} />
        <label className="field">
          <span>Sort by</span>
          <select value={sort} onChange={(event) => setSort(event.target.value)}>
            <option value="title">Title</option>
            <option value="author">Author</option>
          </select>
        </label>
      </div>
      <BookGrid genreId={genreId} search={search} sort={sort} />
    </section>
  );
}
