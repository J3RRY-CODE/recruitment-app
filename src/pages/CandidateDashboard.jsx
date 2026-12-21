import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useRecruitFlowData } from '../data/useRecruitFlowData'
import { useAuth } from '../auth/useAuth'
import ConfirmDialog from '../components/ConfirmDialog'

function formatDate(date) {
  return new Intl.DateTimeFormat('en', { month: 'short', day: 'numeric', year: 'numeric' }).format(new Date(date))
}

function CandidateDashboard() {
  const { jobs, applications, activeCandidateEmail, activeCandidateName, loading, error, refresh, withdrawApplication } = useRecruitFlowData()
  const { updateProfile } = useAuth()
  const [statusFilter, setStatusFilter] = useState('All applications')
  const [editingProfile, setEditingProfile] = useState(false)
  const [profileName, setProfileName] = useState(activeCandidateName)
  const [profileBusy, setProfileBusy] = useState(false)
  const [profileMessage, setProfileMessage] = useState('')
  const [withdrawingId, setWithdrawingId] = useState(null)
  const [withdrawalMessage, setWithdrawalMessage] = useState('')
  const [pendingWithdrawalId, setPendingWithdrawalId] = useState(null)
  const candidateApplications = applications.filter((application) => application.job)

  const stats = ({
    total: candidateApplications.length,
    review: candidateApplications.filter((application) => application.status === 'Pending' || application.status === 'Shortlisted').length,
    shortlisted: candidateApplications.filter((application) => application.status === 'Shortlisted').length,
    hired: candidateApplications.filter((application) => application.status === 'Hired').length,
  })

  const visibleApplications = candidateApplications.filter((application) => (
    statusFilter === 'All applications' || application.status === statusFilter
  ))
  const recommendations = jobs.filter((job) => job.status === 'Open').slice(0, 3)
  const initials = activeCandidateName
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join('') || 'C'

  async function saveProfile(event) {
    event.preventDefault()
    setProfileBusy(true)
    setProfileMessage('')
    try {
      await updateProfile(profileName)
      setProfileMessage('Profile updated.')
      setEditingProfile(false)
    } catch (requestError) {
      setProfileMessage(requestError.message || 'Could not update your profile.')
    } finally {
      setProfileBusy(false)
    }
  }

  async function withdraw(applicationId) {
    setWithdrawingId(applicationId)
    setWithdrawalMessage('')
    const result = await withdrawApplication(applicationId)
    setWithdrawalMessage(result.ok
      ? 'Application withdrawn.'
      : result.message || 'Could not withdraw this application.')
    setWithdrawingId(null)
    setPendingWithdrawalId(null)
  }

  return (
    <div className="candidate-dashboard">
      <aside className="candidate-sidebar">
        <Link to="/" className="sidebar-logo">RecruitFlow</Link>
        <nav className="sidebar-nav" aria-label="Candidate navigation">
          <Link to="/candidate" className="active" aria-current="page">Dashboard</Link>
          <a href="#my-applications">My applications</a>
          <a href="#recommended-jobs">Recommended jobs</a>
          <Link to="/careers">Browse jobs</Link>
        </nav>
        <div className="sidebar-bottom"><Link to="/">Home</Link></div>
      </aside>

      <main className="candidate-main">
        <header className="candidate-header">
          <div>
            <p className="dashboard-eyebrow">CANDIDATE WORKSPACE</p>
            <h1>Welcome back, {activeCandidateName.split(' ')[0]}</h1>
            <p>Keep track of your applications and find your next opportunity.</p>
          </div>
          <Link to="/careers" className="new-job-button">Browse jobs</Link>
        </header>

        <section className="candidate-profile" aria-label="Candidate profile summary">
          <div className="candidate-avatar" aria-hidden="true">{initials}</div>
          <div className="candidate-profile-info">
            <p className="profile-label">CANDIDATE PROFILE</p>
            <h2>{activeCandidateName}</h2>
            <p>{activeCandidateEmail}</p>
            {editingProfile ? (
              <form className="profile-edit-form" onSubmit={saveProfile}>
                <label htmlFor="candidate-full-name" className="visually-hidden">Full name</label>
                <input id="candidate-full-name" value={profileName} onChange={(event) => setProfileName(event.target.value)} minLength="2" required />
                <button type="submit" className="profile-edit-save" disabled={profileBusy}>{profileBusy ? 'Saving…' : 'Save'}</button>
                <button type="button" className="profile-edit-cancel" onClick={() => setEditingProfile(false)}>Cancel</button>
              </form>
            ) : (
              <button type="button" className="profile-edit-button" onClick={() => { setProfileName(activeCandidateName); setEditingProfile(true); setProfileMessage('') }}>Edit profile</button>
            )}
            {profileMessage && <small className="profile-message" role="status">{profileMessage}</small>}
          </div>
          <div className="profile-completion">
            <div><span>Application history</span><strong>{candidateApplications.length} roles</strong></div>
            <div className="profile-progress"><span /></div>
            <small>Loaded from your account</small>
          </div>
        </section>

        <section className="candidate-stats" aria-label="Application statistics">
          <article className="stat-card"><span>Total applications</span><strong>{stats.total}</strong><small>All submitted applications</small></article>
          <article className="stat-card"><span>In review</span><strong>{stats.review}</strong><small>Pending or shortlisted</small></article>
          <article className="stat-card"><span>Shortlisted</span><strong>{stats.shortlisted}</strong><small>Selected for next steps</small></article>
          <article className="stat-card"><span>Hired</span><strong>{stats.hired}</strong><small>Successful applications</small></article>
        </section>

        <section className="candidate-panel" id="my-applications">
          <div className="candidate-panel-heading">
            <div><h2>My applications</h2><p>Your recent applications and their current status.</p></div>
            <label className="application-filter-label">
              <span className="visually-hidden">Filter applications by status</span>
              <select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}>
                <option>All applications</option><option>Pending</option><option>Shortlisted</option><option>Rejected</option><option>Hired</option>
              </select>
            </label>
          </div>
          {error && <p className="application-feedback error" role="alert">{error} <button type="button" onClick={refresh}>Retry</button></p>}
          {withdrawalMessage && <p className="application-feedback" role="status">{withdrawalMessage}</p>}
          {loading ? <p className="candidate-empty" role="status">Loading your applications…</p> : <div className="candidate-applications">
            {visibleApplications.map((application) => (
              <article className="candidate-application-row" key={application.id}>
                <div className="company-mark" aria-hidden="true">{application.job.title.slice(0, 1)}</div>
                <div className="application-role">
                  <strong>{application.job.title}</strong>
                  <span>{application.job.department} <i>·</i> {application.job.location} <i>·</i> Applied {formatDate(application.appliedAt)}</span>
                </div>
                <span className={`candidate-status ${application.status.toLowerCase().replaceAll(' ', '-')}`}>{application.status}</span>
                <Link className="application-view-link" to={`/jobs/${application.jobId}`}>View job</Link>
                {(application.status === 'Pending' || application.status === 'Shortlisted') && (
                  <button type="button" className="application-withdraw-button" onClick={() => setPendingWithdrawalId(application.id)} disabled={withdrawingId === application.id}>
                    {withdrawingId === application.id ? 'Withdrawing…' : 'Withdraw'}
                  </button>
                )}
              </article>
            ))}
            {visibleApplications.length === 0 && (
              <div className="candidate-empty">
                <p>{candidateApplications.length ? 'No applications in this status yet.' : 'You have not applied for any jobs yet.'}</p>
                {!candidateApplications.length && <Link to="/careers" className="text-link">Explore open jobs →</Link>}
              </div>
            )}
          </div>}
          <p className="demo-note">Application status is updated by the recruiter reviewing each role.</p>
        </section>

        <section className="candidate-panel recommended-panel" id="recommended-jobs">
          <div className="candidate-panel-heading">
            <div><h2>Recommended jobs</h2><p>Open roles available to explore.</p></div>
            <Link to="/careers" className="text-link">View all jobs <span aria-hidden="true">→</span></Link>
          </div>
          {loading ? <p className="candidate-empty" role="status">Loading open jobs…</p> : recommendations.length ? (
            <div className="recommended-grid">
              {recommendations.map((job) => (
                <article className="recommended-job-card" key={job.id}>
                  <span className="recommended-department">{job.department}</span>
                  <h3>{job.title}</h3>
                  <p className="recommended-company">{job.location}</p>
                  <div className="recommended-details"><span>{job.type}</span><span>Open</span></div>
                  <Link to={`/jobs/${job.id}`} className="recommended-link">View details <span aria-hidden="true">→</span></Link>
                </article>
              ))}
            </div>
          ) : <p className="candidate-empty">There are no open roles right now. Check back soon.</p>}
          <p className="demo-note">Jobs shown here are current open listings.</p>
        </section>
      </main>
      <ConfirmDialog
        open={Boolean(pendingWithdrawalId)}
        title="Withdraw application?"
        description="This action may affect the application history and cannot be undone under the current database workflow."
        confirmLabel="Withdraw"
        busy={Boolean(withdrawingId)}
        onCancel={() => setPendingWithdrawalId(null)}
        onConfirm={() => withdraw(pendingWithdrawalId)}
      />
    </div>
  )
}

export default CandidateDashboard
