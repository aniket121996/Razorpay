import { Navigate } from 'react-router-dom'

/**
 * Wraps a page and redirects to /login if no token is in localStorage.
 */
function ProtectedRoute({ children }) {
  const token = localStorage.getItem('token')
  if (!token) {
    return <Navigate to="/login" replace />
  }
  return children
}

export default ProtectedRoute
