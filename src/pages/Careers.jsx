import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useRecruitFlowData } from '../data/useRecruitFlowData'

function Careers() {
  const { jobs, loading, error, refresh } = useRecruitFlowData()
  const [search, setSearch] = useState('')
  const visibleJobs = jobs.filter((job) => [job.title, job.department, job.location, job.type].some((value) => value.toLowerCase().includes(search.trim().toLowerCase())))
  return (
    <div className="app careers-page">
      <header className="careers-header"><Link to="/" className="logo">RecruitFlow</Link><nav aria-label="Public navigation"><Link to="/">Home</Link><Link to="/login">Login</Link><Link to="/signup">Sign Up</Link><Link to="/candidate">Candidate Dashboard</Link></nav></header>
      <main className="careers-main">
        <section className="careers-intro"><p className="eyebrow">FIND YOUR NEXT OPPORTUNITY</p><h1>Open roles, new possibilities.</h1><p>Explore current openings and apply for a role that fits your next step.</p></section>
        <div className="careers-search-row"><label className="visually-hidden" htmlFor="career-search">Search open jobs</label><input id="career-search" type="search" placeholder="Search by title, team, or location" value={search} onChange={(event) => setSearch(event.target.value)} /><span>{visibleJobs.length} open {visibleJobs.length === 1 ? 'role' : 'roles'}</span></div>
        {error && <div className="application-feedback error" role="alert">{error} <button type="button" onClick={refresh}>Retry</button></div>}
        {loading ? <p className="candidate-empty" role="status">Loading open jobs…</p> : visibleJobs.length ? <section className="careers-list" aria-label="Open job listings">{visibleJobs.map((job) => <article className="career-card" key={job.id}><div><span className="recommended-department">{job.department}</span><h2>{job.title}</h2><p>{job.location} <span>·</span> {job.type}</p></div><Link to={`/jobs/${job.id}`} className="new-job-button">View details</Link></article>)}</section> : <section className="careers-empty"><h2>{jobs.length ? 'No matching jobs' : 'No open jobs right now'}</h2><p>{jobs.length ? 'Try a different search term.' : 'Check back soon for new opportunities.'}</p>{search && <button className="cancel-button" onClick={() => setSearch('')}>Clear search</button>}</section>}
      </main>
    </div>
  )
}
export default Careers
