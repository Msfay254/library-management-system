import { Navigate, useLocation } from 'react-router-dom';

const TOKEN_KEY = 'token';

export default function ProtectedRoute({ children }) {
  const location = useLocation();
  const token = localStorage.getItem(TOKEN_KEY);

  if (!token) {
    // Remember where the visitor was going, so LoginPage can send them back there
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  return children;
}
