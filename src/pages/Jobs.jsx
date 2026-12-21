import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useRecruitFlowData } from '../data/useRecruitFlowData'
import ConfirmDialog from '../components/ConfirmDialog'

const emptyForm = { title: '', department: '', location: '', type: 'Full-time', status: 'Open', description: '' }

function Jobs() {
  const { jobs, applications, addJob, updateJob, deleteJob, loading, error } = useRecruitFlowData()
  const [busy, setBusy] = useState(false)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('All statuses')
  const [isFormOpen, setIsFormOpen] = useState(false)
  const [editingJobId, setEditingJobId] = useState(null)
  const [form, setForm] = useState(emptyForm)
  const [formError, setFormError] = useState('')
  const [pendingDeleteJob, setPendingDeleteJob] = useState(null)

  const counts = useMemo(() => ({
    total: jobs.length,
    open: jobs.filter((job) => job.status === 'Open').length,
    draft: jobs.filter((job) => job.status === 'Draft').length,
    closed: jobs.filter((job) => job.status === 'Closed').length,
  }), [jobs])

  const filteredJobs = jobs.filter((job) => {
    const query = search.trim().toLowerCase()
    const matchesSearch = !query || [job.title, job.department, job.location, job.type].some((value) => value.toLowerCase().includes(query))
    const matchesStatus = statusFilter === 'All statuses' || job.status === statusFilter
    return matchesSearch && matchesStatus
  })

  function openNewJobForm() {
    setEditingJobId(null)
    setForm(emptyForm)
    setFormError('')
    setIsFormOpen(true)
  }

  function openEditJobForm(job) {
    setEditingJobId(job.id)
    setForm({ title: job.title, department: job.department, location: job.location, type: job.type, status: job.status, description: job.description || '' })
    setFormError('')
    setIsFormOpen(true)
  }

  async function handleSubmit(event) {
    event.preventDefault()
    if (!form.title.trim() || !form.department.trim() || !form.location.trim()) {
      setFormError('Add a job title, department, and location before saving.')
      return
    }
    const cleanForm = Object.fromEntries(Object.entries(form).map(([key, value]) => [key, value.trim()]))
    setBusy(true)
    const result = editingJobId ? await updateJob(editingJobId, cleanForm) : await addJob(cleanForm)
    setBusy(false)
    if (result.ok) setIsFormOpen(false)
    else setFormError(result.message)
  }

  function updateForm(event) {
    const { name, value } = event.target
    setForm((currentForm) => ({ ...currentForm, [name]: value }))
  }

  function changeJobStatus(job) {
    updateJob(job.id, { status: job.status === 'Closed' ? 'Open' : 'Closed' })
  }

  async function removeJob(job) {
    setBusy(true)
    await deleteJob(job.id)
    setBusy(false)
    setPendingDeleteJob(null)
  }

  return (
    <div className="jobs-page">
      <aside className="jobs-sidebar">
        <Link to="/" className="sidebar-logo">RecruitFlow</Link>
        <nav className="sidebar-nav" aria-label="Recruiter navigation">
          <Link to="/recruiter">Dashboard</Link>
          <Link to="/jobs" className="active" aria-current="page">Jobs</Link>
          <Link to="/recruiter#applications">Candidates</Link>
          <Link to="/recruiter#applications">Applications</Link>
        </nav>
        <div className="sidebar-bottom"><Link to="/">Home</Link></div>
      </aside>

      <main className="jobs-main">
        <header className="jobs-header">
          <div>
            <p className="dashboard-eyebrow">RECRUITER WORKSPACE</p>
            <h1>Jobs</h1>
            <p>Manage your open roles and keep hiring moving.</p>
          </div>
          <button className="new-job-button" onClick={openNewJobForm}>+ Post a job</button>
        </header>

        <section className="jobs-stats" aria-label="Job summary">
          <article className="stat-card"><span>Total jobs</span><strong>{counts.total}</strong><small>Across all statuses</small></article>
          <article className="stat-card"><span>Open jobs</span><strong>{counts.open}</strong><small>Accepting applications</small></article>
          <article className="stat-card"><span>Draft jobs</span><strong>{counts.draft}</strong><small>Not published yet</small></article>
          <article className="stat-card"><span>Closed jobs</span><strong>{counts.closed}</strong><small>No longer accepting</small></article>
        </section>

        <section className="jobs-panel">
          <div className="jobs-panel-heading">
            <div><h2>All jobs</h2><p>Manage listings for your organization.</p></div>
            <div className="jobs-filters">
              <label className="visually-hidden" htmlFor="jobs-search">Search jobs</label>
              <input id="jobs-search" type="search" placeholder="Search jobs..." value={search} onChange={(event) => setSearch(event.target.value)} />
              <label className="visually-hidden" htmlFor="jobs-status">Filter by status</label>
              <select id="jobs-status" value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}>
                <option>All statuses</option><option>Open</option><option>Draft</option><option>Closed</option>
              </select>
            </div>
          </div>

          {loading && <p role="status">Loading your jobs…</p>}
          {error && <p className="application-feedback error" role="alert">{error}</p>}
          <div className="jobs-table-wrap">
            <table className="jobs-table">
              <thead><tr><th>Job title</th><th>Department</th><th>Location</th><th>Employment type</th><th>Applicants</th><th>Status</th><th>Actions</th></tr></thead>
              <tbody>
                {filteredJobs.map((job) => (
                  <tr key={job.id}>
                    <td data-label="Job title"><Link className="jobs-title-link" to={`/jobs/${job.id}`}>{job.title}</Link></td>
                    <td data-label="Department">{job.department}</td>
                    <td data-label="Location">{job.location}</td>
                    <td data-label="Employment type">{job.type}</td>
                    <td data-label="Applicants">{applications.filter((application) => application.jobId === job.id).length}</td>
                    <td data-label="Status"><span className={`job-status ${job.status.toLowerCase()}`}>{job.status}</span></td>
                    <td data-label="Actions" className="jobs-actions"><button type="button" onClick={() => openEditJobForm(job)}>Edit</button>{job.status !== 'Draft' && <button type="button" onClick={() => changeJobStatus(job)}>{job.status === 'Open' ? 'Close' : 'Reopen'}</button>}<button type="button" className="delete-job-button" onClick={() => setPendingDeleteJob(job)} disabled={busy}>Delete</button></td>
                  </tr>
                ))}
                {!loading && filteredJobs.length === 0 && <tr><td className="jobs-empty" colSpan="7">No jobs match your search. Try changing your search or status filter.</td></tr>}
              </tbody>
            </table>
          </div>
          <p className="jobs-result-count">Showing {filteredJobs.length} of {jobs.length} jobs</p>
        </section>
      </main>

      {isFormOpen && (
        <div className="job-modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) setIsFormOpen(false) }}>
          <section className="job-modal" role="dialog" aria-modal="true" aria-labelledby="job-form-title">
            <div className="job-modal-heading"><div><p className="dashboard-eyebrow">{editingJobId ? 'EDIT LISTING' : 'NEW LISTING'}</p><h2 id="job-form-title">{editingJobId ? 'Edit job' : 'Post a job'}</h2></div><button type="button" className="modal-close" onClick={() => setIsFormOpen(false)} aria-label="Close form">×</button></div>
            <form onSubmit={handleSubmit}>
              <label>Job title<input name="title" value={form.title} onChange={updateForm} placeholder="e.g. Product Designer" required /></label>
              <label>Department<input name="department" value={form.department} onChange={updateForm} placeholder="e.g. Design" required /></label>
              <label>Location<input name="location" value={form.location} onChange={updateForm} placeholder="e.g. Lagos or Remote" required /></label>
              <label>Employment type<select name="type" value={form.type} onChange={updateForm}><option>Full-time</option><option>Part-time</option><option>Contract</option><option>Internship</option></select></label>
              <label>Status<select name="status" value={form.status} onChange={updateForm}><option>Open</option><option>Draft</option><option>Closed</option></select></label>
              <label>Job description<textarea name="description" value={form.description} onChange={updateForm} rows="4" placeholder="Describe the role and what the successful candidate will do." /></label>
              {formError && <p className="form-error" role="alert">{formError}</p>}
              <div className="job-form-actions"><button type="button" className="cancel-button" onClick={() => setIsFormOpen(false)}>Cancel</button><button type="submit" className="new-job-button" disabled={busy}>{busy ? 'Saving…' : editingJobId ? 'Save changes' : 'Add job'}</button></div>
            </form>
          </section>
        </div>
      )}
      <ConfirmDialog
        open={Boolean(pendingDeleteJob)}
        title="Delete job?"
        description={pendingDeleteJob ? `Deleting "${pendingDeleteJob.title}" will also remove its applications under the current database baseline.` : ''}
        confirmLabel="Delete"
        busy={busy}
        onCancel={() => setPendingDeleteJob(null)}
        onConfirm={() => removeJob(pendingDeleteJob)}
      />
    </div>
  )
}

export default Jobs
