import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useRecruitFlowData } from '../data/useRecruitFlowData'
import { useAuth } from '../auth/useAuth'

function JobDetails() {
  const { jobId } = useParams()
  const { jobs, applications, loading, error, addApplication } = useRecruitFlowData()
  const { user, profile, hasRole } = useAuth()
  const job = jobs.find((item) => item.id === jobId)
  const [showForm, setShowForm] = useState(false)
  const [coverLetter, setCoverLetter] = useState('')
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState(null)
  const hasApplied = applications.some((application) => application.jobId === jobId)

  async function handleSubmit(event) {
    event.preventDefault()
    setBusy(true)
    const result = await addApplication({ jobId, coverLetter })
    setMessage({ type: result.ok ? 'success' : 'error', text: result.ok ? 'Application submitted successfully.' : result.message })
    if (result.ok) setShowForm(false)
    setBusy(false)
  }

  if (loading) return <main className="job-detail-page"><p role="status">Loading job…</p></main>
  if (error && !job) return <main className="job-detail-page"><section className="job-detail-card"><p role="alert">{error}</p><Link to="/careers" className="new-job-button">Browse jobs</Link></section></main>
  if (!job) return <main className="job-detail-page"><Link to="/" className="auth-logo">RecruitFlow</Link><section className="job-detail-card job-detail-empty"><p className="dashboard-eyebrow">JOB LISTING</p><h1>Job not found</h1><p>This listing may have been removed or the address may be incorrect.</p><Link to="/careers" className="new-job-button">Browse jobs</Link></section></main>

  return (
    <main className="job-detail-page">
      <div className="job-detail-topbar"><Link to="/" className="auth-logo">RecruitFlow</Link><Link to="/careers" className="text-link">← Browse jobs</Link></div>
      <article className="job-detail-card"><p className="dashboard-eyebrow">{job.department.toUpperCase()} · {job.status.toUpperCase()}</p><h1>{job.title}</h1><div className="job-detail-meta"><span>{job.location}</span><span>{job.type}</span></div><div className="job-detail-description"><h2>About this role</h2><p>{job.description || 'Details for this role will be added soon.'}</p></div>
        {job.status === 'Open' ? <>
          {!user && <p className="application-feedback"> <Link to="/login">Log in</Link> or <Link to="/signup">create an account</Link> with candidate access to apply.</p>}
          {user && hasRole('candidate') && hasApplied && <p className="application-feedback success">You have already applied for this role.</p>}
          {user && hasRole('candidate') && !hasApplied && !showForm && <button type="button" className="new-job-button" onClick={() => setShowForm(true)}>Apply for this job</button>}
          {user && hasRole('recruiter') && !hasRole('candidate') && <p className="application-feedback">Recruiter accounts cannot submit candidate applications.</p>}
          {message && <div className={`application-feedback ${message.type}`} role={message.type === 'error' ? 'alert' : 'status'}>{message.text}{message.type === 'success' && <Link to="/candidate" className="application-dashboard-link">Open Candidate Dashboard</Link>}</div>}
          {showForm && <form className="application-form" onSubmit={handleSubmit}><h2>Apply for this role</h2><p>Applying as {profile?.full_name} ({profile?.email}).</p><label>Short note (optional)<textarea value={coverLetter} onChange={(event) => setCoverLetter(event.target.value)} rows="4" placeholder="Share why this role interests you." /></label><div className="job-form-actions"><button type="button" className="cancel-button" onClick={() => setShowForm(false)}>Cancel</button><button type="submit" className="new-job-button" disabled={busy}>{busy ? 'Submitting…' : 'Submit application'}</button></div></form>}
        </> : <p className="application-feedback error">This job is {job.status.toLowerCase()} and is not accepting applications.</p>}
        {error && <p className="application-feedback error" role="alert">{error}</p>}
      </article>
    </main>
  )
}
export default JobDetails
