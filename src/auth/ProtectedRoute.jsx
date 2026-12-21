import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from './useAuth'
import { supabaseConfigured } from '../lib/supabaseClient'

function ProtectedRoute({ role, children }) {
  const { user, profile, profileError, authLoading, profileLoading, membershipLoading, membershipError, hasRole } = useAuth()
  const location = useLocation()

  if (!supabaseConfigured) {
    return <main className="route-message"><h1>Supabase setup required</h1><p>Configure the Supabase environment variables and restart the app before signing in.</p></main>
  }
  if (authLoading || (user && (profileLoading || membershipLoading))) return <main className="route-message" role="status">Loading your account…</main>
  if (!user) return <Navigate to="/login" replace state={{ from: location }} />
  if (profileError || !profile) return <main className="route-message"><h1>Account setup incomplete</h1><p>{profileError || 'Your user profile could not be loaded.'}</p></main>
  if (membershipError) {
    return <main className="route-message"><h1>Account access unavailable</h1><p>We could not verify your account memberships. Sign in again or contact an administrator.</p></main>
  }
  if (!hasRole(role)) {
    if (hasRole('admin')) return <Navigate to="/admin" replace />
    if (hasRole('recruiter')) return <Navigate to="/recruiter" replace />
    if (hasRole('candidate')) return <Navigate to="/candidate" replace />
    return <Navigate to="/" replace />
  }

  return children
}

export default ProtectedRoute
