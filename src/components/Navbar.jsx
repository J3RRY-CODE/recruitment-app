import { useState } from 'react'
import { Link, NavLink, useNavigate } from 'react-router-dom'
import { useAuth } from '../auth/useAuth'

function Navbar() {
  const [menuOpen, setMenuOpen] = useState(false)
  const { user, hasRole, signOut } = useAuth()
  const navigate = useNavigate()
  async function handleSignOut() {
    try {
      await signOut()
      setMenuOpen(false)
      navigate('/login', { replace: true })
    } catch {
      window.alert('You could not be logged out. Please try again.')
    }
  }
  return (
    <nav className="navbar">
      <Link to="/" className="logo">RecruitFlow</Link>
      <button className="mobile-menu-button" type="button" aria-expanded={menuOpen} aria-controls="primary-navigation" onClick={() => setMenuOpen((open) => !open)}>{menuOpen ? 'Close menu' : 'Open menu'}</button>
      <div id="primary-navigation" className={`nav-links ${menuOpen ? 'is-open' : ''}`}>
        <NavLink to="/">Home</NavLink><NavLink to="/careers">Find jobs</NavLink>
        {user ? <><NavLink to={hasRole('admin') ? '/admin' : hasRole('recruiter') ? '/recruiter' : '/candidate'}>{hasRole('admin') ? 'Admin' : 'Dashboard'}</NavLink><button type="button" onClick={handleSignOut}>Log out</button></> : <><NavLink to="/login">Login</NavLink><NavLink to="/signup">Sign Up</NavLink></>}
      </div>
    </nav>
  )
}
export default Navbar
