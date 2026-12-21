import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../auth/useAuth'

function ResetPassword() {
  const [showPassword, setShowPassword] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const { updatePassword } = useAuth()
  const navigate = useNavigate()

  async function handleSubmit(event) {
    event.preventDefault()
    setBusy(true)
    setError('')
    setMessage('')
    const form = new FormData(event.currentTarget)
    const password = form.get('password')
    const confirmation = form.get('confirmation')
    if (password !== confirmation) {
      setError('Passwords do not match.')
      setBusy(false)
      return
    }
    try {
      const { error: updateError } = await updatePassword(password)
      if (updateError) throw updateError
      setMessage('Your password has been updated.')
      event.currentTarget.reset()
      window.setTimeout(() => navigate('/login', { replace: true }), 1200)
    } catch (requestError) {
      setError(requestError.message || 'Could not update your password. The reset link may have expired.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <main className="auth-page">
      <Link to="/" className="auth-logo">RecruitFlow</Link>
      <section className="auth-card">
        <p className="auth-eyebrow">SET A NEW PASSWORD</p>
        <h1>Choose a new password</h1>
        <p className="auth-intro">Use at least 8 characters for your new password.</p>
        {error && <div className="application-feedback error" role="alert">{error}</div>}
        {message && <div className="auth-success" role="status">{message}</div>}
        <form className="auth-form" onSubmit={handleSubmit}>
          <label htmlFor="reset-password">New password</label>
          <div className="password-field"><input id="reset-password" name="password" type={showPassword ? 'text' : 'password'} autoComplete="new-password" minLength="8" required /><button type="button" className="password-toggle" onClick={() => setShowPassword((visible) => !visible)}>{showPassword ? 'Hide' : 'Show'}</button></div>
          <label htmlFor="reset-confirmation">Confirm password</label>
          <input id="reset-confirmation" name="confirmation" type={showPassword ? 'text' : 'password'} autoComplete="new-password" minLength="8" required />
          <button type="submit" className="auth-submit" disabled={busy}>{busy ? 'Updating…' : 'Update password'}</button>
        </form>
        <p className="auth-switch"><Link to="/login">Back to login</Link></p>
      </section>
    </main>
  )
}

export default ResetPassword
