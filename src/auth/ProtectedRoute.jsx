import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from './useAuth'
import { supabaseConfigured } from '../lib/supabaseClient'

function ProtectedRoute({ role, children }) {
  const { user, profile, authLoading, profileLoading, profileError } = useAuth()
  const location = useLocation()

  if (!supabaseConfigured) {
    return <main className="route-message"><h1>Supabase setup required</h1><p>Configure the Supabase environment variables and restart the app before signing in.</p></main>
  }
  if (authLoading || (user && profileLoading)) return <main className="route-message" role="status">Loading your account…</main>
  if (!user) return <Navigate to="/login" replace state={{ from: location }} />
  if (profileError || !profile) return <main className="route-message"><h1>Account setup incomplete</h1><p>{profileError || 'Your user profile could not be loaded.'}</p></main>
  if (profile.role !== role) return <Navigate to={profile.role === 'recruiter' ? '/recruiter' : '/candidate'} replace />

  return children
}

export default ProtectedRoute
