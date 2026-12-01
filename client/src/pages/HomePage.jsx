import { useState } from 'react';
import BookGrid from '../components/BookGrid.jsx';
import GenreFilter from '../components/GenreFilter.jsx';
import SearchBar from '../components/SearchBar.jsx';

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
