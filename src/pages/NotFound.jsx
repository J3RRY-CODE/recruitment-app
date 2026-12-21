import { Link, useNavigate } from 'react-router-dom'

function NotFound() {
  const navigate = useNavigate()

  return (
    <main className="not-found-page">
      <Link to="/" className="not-found-logo">RecruitFlow</Link>
      <section className="not-found-card">
        <span className="not-found-code">404</span>
        <p className="dashboard-eyebrow">PAGE NOT FOUND</p>
        <h1>We can’t find that page.</h1>
        <p className="not-found-description">The address may be incorrect, or the page may have moved. Choose a page below to keep going.</p>
        <div className="not-found-actions">
          <Link className="new-job-button" to="/">Home</Link>
          <Link className="not-found-secondary" to="/jobs">Jobs</Link>
        </div>
        <div className="not-found-dashboards">
          <Link to="/recruiter">Recruiter dashboard</Link>
          <Link to="/candidate">Candidate dashboard</Link>
        </div>
        <button className="not-found-back" onClick={() => navigate(-1)}>Go back to previous page</button>
      </section>
    </main>
  )
}

export default NotFound
