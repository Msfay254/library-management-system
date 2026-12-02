import { createContext, useCallback, useContext, useEffect, useMemo, useReducer } from 'react';

const TOKEN_KEY = 'token';
const GUEST = 'guest';

// One saved list per owner: "readingList:guest", "readingList:<user id>"
const storageKey = (owner) => `readingList:${owner}`;

const ReadingListContext = createContext(null);

// Read a saved list; anything unreadable counts as an empty list
function readList(owner) {
  try {
    const parsed = JSON.parse(localStorage.getItem(storageKey(owner)) ?? '[]');
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

// A JWT has three parts separated by dots. The middle part holds { sub: <user id>, ... }
function ownerFromToken() {
  try {
    const token = localStorage.getItem(TOKEN_KEY);
    if (!token) return GUEST;
    const payload = JSON.parse(atob(token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')));
    return payload.sub ? String(payload.sub) : GUEST;
  } catch {
    return GUEST;
  }
}

// Keep the first list as is, and add the books of the second that are not in it yet
function mergeLists(primary, extra) {
  const seen = new Set(primary.map((book) => book.id));
  return [...primary, ...extra.filter((book) => !seen.has(book.id))];
}

// The state is { owner, items }. The reducer only calculates, it never touches storage.
function readingListReducer(state, action) {
  switch (action.type) {
    case 'ADD_BOOK':
      if (state.items.some((book) => book.id === action.book.id)) return state;
      return { ...state, items: [...state.items, action.book] };
    case 'REMOVE_BOOK':
      return { ...state, items: state.items.filter((book) => book.id !== action.id) };
    case 'CLEAR_LIST':
      return { ...state, items: [] };
    case 'SIGN_IN': {
      // Stretch: a guest's books are merged into the account's list on login
      const guestItems = state.owner === GUEST ? state.items : [];
      return { owner: action.owner, items: mergeLists(action.accountItems, guestItems) };
    }
    case 'SIGN_OUT':
      return { owner: GUEST, items: action.guestItems };
    default:
      return state;
  }
}

export function ReadingListProvider({ children }) {
  // Restore: start from whatever is saved for the current owner
  const [state, dispatch] = useReducer(readingListReducer, undefined, () => {
    const owner = ownerFromToken();
    return { owner, items: readList(owner) };
  });

  // Persist: save the list under the owner's key after every change
  useEffect(() => {
    try {
      localStorage.setItem(storageKey(state.owner), JSON.stringify(state.items));
    } catch {
      // Storage may be full or blocked. The list still works in memory.
    }
  }, [state.owner, state.items]);

  const addBook = useCallback((book) => {
    dispatch({ type: 'ADD_BOOK', book: { id: book.id, title: book.title, author: book.author } });
  }, []);
  const removeBook = useCallback((id) => dispatch({ type: 'REMOVE_BOOK', id }), []);
  const clearList = useCallback(() => dispatch({ type: 'CLEAR_LIST' }), []);

  // Call right after a token has been stored
  const signIn = useCallback(() => {
    const owner = ownerFromToken();
    const accountItems = readList(owner);
    // The guest's books now live in the account's list, so drop the guest copy
    if (owner !== GUEST) localStorage.removeItem(storageKey(GUEST));
    dispatch({ type: 'SIGN_IN', owner, accountItems });
  }, []);

  // Call right after the token has been removed
  const signOut = useCallback(() => {
    dispatch({ type: 'SIGN_OUT', guestItems: readList(GUEST) });
  }, []);

  const value = useMemo(
    () => ({
      items: state.items,
      hasBook: (id) => state.items.some((book) => book.id === id),
      addBook,
      removeBook,
      clearList,
      signIn,
      signOut,
    }),
    [state.items, addBook, removeBook, clearList, signIn, signOut],
  );

  return <ReadingListContext.Provider value={value}>{children}</ReadingListContext.Provider>;
}

export function useReadingList() {
  const context = useContext(ReadingListContext);
  if (!context) {
    throw new Error('useReadingList must be used inside <ReadingListProvider>');
  }
  return context;
}
