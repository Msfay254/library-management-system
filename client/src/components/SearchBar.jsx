import { useEffect, useState } from 'react';

const DEBOUNCE_MS = 400;

export default function SearchBar({ onSearch }) {
  const [value, setValue] = useState('');

  useEffect(() => {
    // Wait until the user stops typing, then report the text to the parent.
    const timer = setTimeout(() => {
      onSearch(value.trim());
    }, DEBOUNCE_MS);

    // Cleanup: typing again (or leaving the page) cancels the pending timer,
    // so only the last pause triggers a search.
    return () => clearTimeout(timer);
  }, [value, onSearch]);

  return (
    <label className="field grow">
      <span>Search</span>
      <input
        type="search"
        value={value}
        onChange={(event) => setValue(event.target.value)}
        placeholder="Search by title or author"
      />
    </label>
  );
}
