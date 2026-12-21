import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useRecruitFlowData } from '../data/useRecruitFlowData'
import { canRecruiterTransition } from '../lib/applicationTransitions'

function RecruiterDashboard() {
  const { jobs, applications, updateApplicationStatus, loading, error, refresh } = useRecruitFlowData()
  const [applicationSearch, setApplicationSearch] = useState('')
  const [applicationStatus, setApplicationStatus] = useState('All statuses')
  const [selectedApplication, setSelectedApplication] = useState(null)
  const openJobs = jobs.filter((job) => job.status === 'Open').length
  const candidateCount = new Set(applications.map((application) => application.candidateEmail.toLowerCase())).size
  const shortlistedCount = applications.filter((application) => application.status === 'Shortlisted').length
  const filteredApplications = applications.filter((application) => {
    const query = applicationSearch.trim().toLowerCase()
    const matchesSearch = !query || [application.candidateName, application.candidateEmail, application.job?.title]
      .some((value) => value?.toLowerCase().includes(query))
    const matchesStatus = applicationStatus === 'All statuses' || application.status === applicationStatus
    return matchesSearch && matchesStatus
  })

  return (
    <div className="dashboard">
      <aside className="sidebar">
        <Link to="/" className="sidebar-logo">RecruitFlow</Link>
        <nav className="sidebar-nav" aria-label="Recruiter navigation">
          <Link to="/recruiter" className="active" aria-current="page">Dashboard</Link>
          <Link to="/jobs">Jobs</Link>
          <a href="#applications">Applications</a>
        </nav>
        <div className="sidebar-bottom"><Link to="/">Home</Link></div>
      </aside>
      <main className="dashboard-main">
        <header className="dashboard-header">
          <div><p className="dashboard-eyebrow">RECRUITER WORKSPACE</p><h1>Your hiring overview</h1><p>Track your open roles and review candidates who applied.</p></div>
          <Link className="new-job-button" to="/jobs">+ Post a job</Link>
        </header>
        <section className="stats-grid" aria-label="Recruitment summary">
          <div className="stat-card"><span>Open jobs</span><strong>{openJobs}</strong><small>Accepting applications</small></div>
          <div className="stat-card"><span>Candidates</span><strong>{candidateCount}</strong><small>Applicants to your jobs</small></div>
          <div className="stat-card"><span>Applications</span><strong>{applications.length}</strong><small>Across your job listings</small></div>
          <div className="stat-card" id="interviews"><span>Shortlisted</span><strong>{shortlistedCount}</strong><small>Selected candidates</small></div>
        </section>
        <section className="dashboard-section" id="applications">
          <div className="section-heading">
            <div><h2>Applications</h2><p>Review applications submitted to your job listings.</p></div>
            <Link to="/jobs">Manage jobs</Link>
          </div>
          <div className="applications-filter-row">
            <label><span className="visually-hidden">Search applications</span><input type="search" placeholder="Search candidate or job" value={applicationSearch} onChange={(event) => setApplicationSearch(event.target.value)} /></label>
            <label><span className="visually-hidden">Filter application status</span><select value={applicationStatus} onChange={(event) => setApplicationStatus(event.target.value)}><option>All statuses</option><option>Pending</option><option>Shortlisted</option><option>Rejected</option><option>Hired</option></select></label>
          </div>
          {error && <p className="application-feedback error" role="alert">{error} <button type="button" onClick={refresh}>Retry</button></p>}
          {loading ? <p role="status">Loading your recruitment data…</p> : applications.length ? (
            filteredApplications.length ? (
              <div className="applications-table recruiter-applications-table">
                <div className="table-header"><span>Candidate</span><span>Position</span><span>Status</span><span>Review</span></div>
                {filteredApplications.map((application) => {
                  const job = application.job || jobs.find((item) => item.id === application.jobId)
                  return (
                    <div className="application-row recruiter-application-row" key={application.id}>
                      <span className="recruiter-candidate-name">{application.candidateName}<small>{application.candidateEmail}</small></span>
                      <span>{job ? <Link to={`/jobs/${job.id}`}>{job.title}</Link> : 'Job listing unavailable'}</span>
                      <label className="recruiter-status-label"><span className="visually-hidden">Status for {application.candidateName}</span><select value={application.status} onChange={(event) => updateApplicationStatus(application.id, event.target.value, application.status)}><option>Pending</option>{['Shortlisted', 'Rejected', 'Hired'].map((status) => <option key={status} disabled={!canRecruiterTransition(application.status, status)}>{status}</option>)}</select></label>
                      <button type="button" className="application-view-button" onClick={() => setSelectedApplication(application)}>Open</button>
                    </div>
                  )
                })}
              </div>
            ) : <div className="recruiter-empty"><p>No applications match your filters.</p><button type="button" className="cancel-button" onClick={() => { setApplicationSearch(''); setApplicationStatus('All statuses') }}>Clear filters</button></div>
          ) : <div className="recruiter-empty"><p>No applications yet.</p><Link to="/jobs">Post a job to get started</Link></div>}
        </section>
      </main>
      {selectedApplication && (
        <div className="job-modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) setSelectedApplication(null) }}>
          <section className="job-modal application-detail-modal" role="dialog" aria-modal="true" aria-labelledby="application-detail-title">
            <div className="job-modal-heading"><div><p className="dashboard-eyebrow">APPLICATION</p><h2 id="application-detail-title">{selectedApplication.candidateName}</h2></div><button type="button" className="modal-close" onClick={() => setSelectedApplication(null)} aria-label="Close application">×</button></div>
            <p><strong>Email:</strong> {selectedApplication.candidateEmail}</p>
            <p><strong>Applied:</strong> {selectedApplication.appliedAt ? new Date(selectedApplication.appliedAt).toLocaleDateString() : 'Unknown'}</p>
            <p><strong>Status:</strong> {selectedApplication.status}</p>
            <h3>Candidate note</h3>
            <p className="application-cover-letter">{selectedApplication.coverLetter || 'No note was included.'}</p>
            <div className="job-form-actions"><button type="button" className="cancel-button" onClick={() => setSelectedApplication(null)}>Close</button></div>
          </section>
        </div>
      )}
    </div>
  )
}
export default RecruiterDashboard
