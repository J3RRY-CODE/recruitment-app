import { lazy, Suspense } from 'react'
import { BrowserRouter, Routes, Route } from 'react-router-dom'
import './App.css'

const Landing = lazy(() => import('./pages/Landing'))
const Login = lazy(() => import('./pages/Login'))
const Signup = lazy(() => import('./pages/Signup'))
const RecruiterDashboard = lazy(() => import('./pages/RecruiterDashboard'))
const CandidateDashboard = lazy(() => import('./pages/CandidateDashboard'))
const AdminDashboard = lazy(() => import('./pages/AdminDashboard'))
const Jobs = lazy(() => import('./pages/Jobs'))
const JobDetails = lazy(() => import('./pages/JobDetails'))
const Careers = lazy(() => import('./pages/Careers'))
const NotFound = lazy(() => import('./pages/NotFound'))
const ForgotPassword = lazy(() => import('./pages/ForgotPassword'))
const ResetPassword = lazy(() => import('./pages/ResetPassword'))
import { RecruitFlowDataProvider } from './data/RecruitFlowData'
import { AuthProvider } from './auth/AuthProvider'
import ProtectedRoute from './auth/ProtectedRoute'

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <RecruitFlowDataProvider>
          <Suspense fallback={<div className="page-loader" role="status">Loading...</div>}>
            <Routes>
              <Route path="/" element={<Landing />} />
              <Route path="/login" element={<Login />} />
              <Route path="/signup" element={<Signup />} />
              <Route path="/forgot-password" element={<ForgotPassword />} />
              <Route path="/reset-password" element={<ResetPassword />} />
              <Route path="/recruiter" element={<ProtectedRoute role="recruiter"><RecruiterDashboard /></ProtectedRoute>} />
              <Route path="/candidate" element={<ProtectedRoute role="candidate"><CandidateDashboard /></ProtectedRoute>} />
              <Route path="/admin" element={<ProtectedRoute role="admin"><AdminDashboard /></ProtectedRoute>} />
              <Route path="/jobs" element={<ProtectedRoute role="recruiter"><Jobs /></ProtectedRoute>} />
              <Route path="/careers" element={<Careers />} />
              <Route path="/jobs/:jobId" element={<JobDetails />} />
              <Route path="*" element={<NotFound />} />
            </Routes>
          </Suspense>
        </RecruitFlowDataProvider>
      </AuthProvider>
    </BrowserRouter>
  )
}

export default App
