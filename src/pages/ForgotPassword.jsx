import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../auth/useAuth'
import { supabaseConfigured } from '../lib/supabaseClient'

function ForgotPassword() {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const { resetPassword } = useAuth()

  return (
    <main className="auth-page">
      <Link to="/" className="auth-logo">RecruitFlow</Link>
      <section className="auth-card">
        <p className="auth-eyebrow">ACCOUNT RECOVERY</p>
        <h1>Reset your password</h1>
        <p className="auth-intro">Enter your email and we will send you a secure reset link.</p>
        {!supabaseConfigured && <div className="application-feedback error" role="alert">Supabase environment variables are missing.</div>}
        {error && <div className="application-feedback error" role="alert">{error}</div>}
        {message && <div className="auth-success" role="status">{message}</div>}
        <form className="auth-form" onSubmit={async (event) => {
          event.preventDefault()
          setBusy(true)
          setError('')
          setMessage('')
          const form = new FormData(event.currentTarget)
          try {
            const { error: requestError } = await resetPassword({
              email: form.get('email').trim(),
              redirectTo: `${window.location.origin}/reset-password`,
            })
            if (requestError) throw requestError
            setMessage('If an account exists for that email, a password reset link has been sent.')
            event.currentTarget.reset()
          } catch (requestError) {
            setError(requestError.message || 'Could not send a password reset email.')
          } finally {
            setBusy(false)
          }
        }}>
          <label htmlFor="forgot-email">Email address</label>
          <input id="forgot-email" name="email" type="email" autoComplete="email" placeholder="you@example.com" required />
          <button type="submit" className="auth-submit" disabled={busy || !supabaseConfigured}>{busy ? 'Sending…' : 'Send reset link'}</button>
        </form>
        <p className="auth-switch"><Link to="/login">← Back to login</Link></p>
      </section>
    </main>
  )
}

export default ForgotPassword
