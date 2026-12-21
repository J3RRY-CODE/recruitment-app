import { Link } from 'react-router-dom'
import Navbar from '../components/Navbar'

function Landing() {
  return (
    <div className="app">
      <Navbar />

      <main className="hero-section">
        <div className="hero-content">
          <p className="eyebrow">MODERN RECRUITMENT PLATFORM</p>

          <h1>
            Find the right people.
            <br />
            Build better teams.
          </h1>

          <p className="hero-description">
            A smarter workspace for recruitment companies to manage jobs,
            candidates, applications, and hiring—all in one place.
          </p>

          <div className="hero-buttons">
            <Link className="primary-button" to="/signup">Start recruiting</Link>
            <Link className="secondary-button" to="/careers">Explore jobs</Link>
          </div>
        </div>
      </main>
    </div>
  )
}

export default Landing


