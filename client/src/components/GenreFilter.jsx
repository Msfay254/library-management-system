import { useEffect, useState } from 'react';

const API_URL = import.meta.env.VITE_API_URL;

export default function GenreFilter({ value, onChange }) {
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
