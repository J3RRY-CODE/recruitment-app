import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../auth/useAuth'
import { supabaseConfigured } from '../lib/supabaseClient'

function Signup() {
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)
  const { signUp } = useAuth()

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')
    setMessage('')
    setBusy(true)
    const formElement = event.currentTarget
    const form = new FormData(formElement)
    try {
      const { data, error: signUpError } = await signUp({
        email: form.get('email').trim(),
        password: form.get('password'),
        fullName: form.get('name').trim(),
        requestedRole: form.get('accountType').toLowerCase(),
      })
      if (signUpError) throw signUpError
      setMessage(data.session
        ? 'Your account has been created. A candidate profile is active now; recruiter access requires authorization by your project administrator.'
        : 'Check your email to confirm your address. A candidate profile is created after confirmation; recruiter access requires authorization by your project administrator.')
      formElement.reset()
    } catch (requestError) {
      setError(requestError.message || 'Could not create your account.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <main className="auth-page">
      <Link to="/" className="auth-logo">RecruitFlow</Link>
      <section className="auth-card">
        <p className="auth-eyebrow">GET STARTED</p>
        <h1>Create your account</h1>
        <p className="auth-intro">Join RecruitFlow to make your next move.</p>
        {!supabaseConfigured && <div className="application-feedback error" role="alert">Supabase environment variables are missing. Configure src/.env.local and restart Vite.</div>}
        {error && <div className="application-feedback error" role="alert">{error}</div>}
        {message && <div className="auth-success" role="status">{message}</div>}
        <form className="auth-form" onSubmit={handleSubmit}>
          <label htmlFor="signup-name">Full name</label>
          <input id="signup-name" name="name" type="text" autoComplete="name" placeholder="Your name" required />
          <label htmlFor="signup-email">Email address</label>
          <input id="signup-email" name="email" type="email" autoComplete="email" placeholder="you@example.com" required />
          <label htmlFor="signup-password">Password</label>
          <div className="password-field"><input id="signup-password" name="password" type={showPassword ? 'text' : 'password'} autoComplete="new-password" minLength="8" placeholder="At least 8 characters" required /><button type="button" className="password-toggle" onClick={() => setShowPassword((visible) => !visible)} aria-label={showPassword ? 'Hide password' : 'Show password'}>{showPassword ? 'Hide' : 'Show'}</button></div>
          <label htmlFor="account-type">Account type</label>
          <select id="account-type" name="accountType" defaultValue="Candidate" required><option value="Candidate">Candidate</option><option value="Recruiter">Recruiter</option></select>
          <p className="demo-note">New accounts start with candidate access. Recruiter access must be assigned by an authorized project administrator.</p>
          <button type="submit" className="auth-submit" disabled={busy || !supabaseConfigured}>{busy ? 'Creating account…' : 'Create account'}</button>
        </form>
        <p className="auth-switch">Already have an account? <Link to="/login">Log in</Link></p>
        <Link to="/" className="auth-home-link">← Return to homepage</Link>
      </section>
    </main>
  )
}

export default Signup
