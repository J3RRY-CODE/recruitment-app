import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../auth/useAuth'
import { supabase, supabaseConfigured } from '../lib/supabaseClient'
import { normalizeMemberships } from '../auth/roleUtils'

function Login() {
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const { signIn } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')
    setBusy(true)
    try {
      const form = new FormData(event.currentTarget)
      const { error: signInError } = await signIn({ email: form.get('email').trim(), password: form.get('password') })
      if (signInError) throw signInError
      const { data: sessionData } = await supabase.auth.getSession()
      let destination = location.state?.from?.pathname || '/'
      if (!location.state?.from && sessionData.session?.user?.id) {
        const { data: profile } = await supabase
          .from('profiles')
          .select('role')
          .eq('id', sessionData.session.user.id)
          .maybeSingle()
        const { data: roleRows } = await supabase
          .from('user_roles')
          .select('role')
          .eq('user_id', sessionData.session.user.id)
        const memberships = normalizeMemberships(roleRows, profile?.role)
        if (memberships.includes('admin')) destination = '/admin'
        else if (memberships.includes('recruiter')) destination = '/recruiter'
        else destination = '/candidate'
      }
      navigate(destination, { replace: true })
    } catch (requestError) {
      setError(requestError.message || 'Could not sign in.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <main className="auth-page">
      <Link to="/" className="auth-logo">RecruitFlow</Link>
      <section className="auth-card">
        <p className="auth-eyebrow">WELCOME BACK</p>
        <h1>Log in to your account</h1>
        <p className="auth-intro">Enter your details to continue to RecruitFlow.</p>
        {!supabaseConfigured && <div className="application-feedback error" role="alert">Supabase environment variables are missing. Configure src/.env.local and restart Vite.</div>}
        {error && <div className="application-feedback error" role="alert">{error}</div>}
        <form className="auth-form" onSubmit={handleSubmit}>
          <label htmlFor="login-email">Email address</label>
          <input id="login-email" name="email" type="email" autoComplete="email" placeholder="you@company.com" required />
          <label htmlFor="login-password">Password</label>
          <div className="password-field">
            <input id="login-password" name="password" type={showPassword ? 'text' : 'password'} autoComplete="current-password" placeholder="Enter your password" required />
            <button type="button" className="password-toggle" onClick={() => setShowPassword((visible) => !visible)} aria-label={showPassword ? 'Hide password' : 'Show password'}>{showPassword ? 'Hide' : 'Show'}</button>
          </div>
          <p className="auth-switch auth-switch-left"><Link to="/forgot-password">Forgot your password?</Link></p>
          <button type="submit" className="auth-submit" disabled={busy || !supabaseConfigured}>{busy ? 'Logging in…' : 'Login'}</button>
        </form>
        <p className="auth-switch">New to RecruitFlow? <Link to="/signup">Create an account</Link></p>
        <Link to="/" className="auth-home-link">← Return to homepage</Link>
      </section>
    </main>
  )
}

export default Login
