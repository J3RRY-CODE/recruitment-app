import { Link } from 'react-router-dom'
import { useRecruitFlowData } from '../data/useRecruitFlowData'

function AdminDashboard() {
  const { jobs, applications, loading, error, refresh } = useRecruitFlowData()
  const openJobs = jobs.filter((job) => job.status === 'Open').length
  const withdrawnApplications = applications.filter((application) => application.status === 'Withdrawn').length

  return (
    <main className="candidate-main admin-dashboard">
      <header className="candidate-header">
        <div>
          <p className="dashboard-eyebrow">ADMIN WORKSPACE</p>
          <h1>Platform overview</h1>
          <p>Review platform activity and approved recruiter operations.</p>
        </div>
        <Link className="new-job-button" to="/recruiter">Recruiter workspace</Link>
      </header>

      {error && (
        <p className="application-feedback error" role="alert">
          {error} <button type="button" onClick={refresh}>Retry</button>
        </p>
      )}

      {loading ? (
        <p role="status">Loading platform overview…</p>
      ) : (
        <section className="candidate-stats" aria-label="Platform statistics">
          <article className="stat-card"><span>Total jobs</span><strong>{jobs.length}</strong><small>Across all statuses</small></article>
          <article className="stat-card"><span>Open jobs</span><strong>{openJobs}</strong><small>Accepting applications</small></article>
          <article className="stat-card"><span>Applications</span><strong>{applications.length}</strong><small>Across the platform</small></article>
          <article className="stat-card"><span>Withdrawn</span><strong>{withdrawnApplications}</strong><small>Historical applications</small></article>
        </section>
      )}

      <section className="candidate-panel">
        <div className="candidate-panel-heading">
          <div>
            <h2>Administrative controls</h2>
            <p>Recruiter approval, account suspension and audit controls require the approved database migration and trusted server operations.</p>
          </div>
        </div>
      </section>
    </main>
  )
}

export default AdminDashboard
