import { useCallback, useEffect, useMemo, useState } from 'react'
import { RecruitFlowDataContext } from './RecruitFlowDataContext'
import { useAuth } from '../auth/useAuth'
import { supabase, supabaseConfigured } from '../lib/supabaseClient'
import { normalizeApplicationStatus } from '../lib/statusUtils'
import { canRecruiterTransition } from '../lib/applicationTransitions'

const titleCase = (value = '') => value.replaceAll('_', ' ').replace(/\b\w/g, (letter) => letter.toUpperCase())
const toJob = (row) => ({ ...row, type: row.employment_type, status: titleCase(row.status) })
const toApplication = (row) => ({
  ...row,
  jobId: row.job_id,
  candidateName: row.candidate?.full_name || 'Candidate',
  candidateEmail: row.candidate?.email || '',
  coverLetter: row.cover_letter || '',
  appliedAt: row.created_at,
  status: normalizeApplicationStatus(row.status),
  job: row.job ? toJob(row.job) : undefined,
})

export function RecruitFlowDataProvider({ children }) {
  const { user, profile, hasRole, authLoading } = useAuth()
  const canRecruiter = hasRole('recruiter') || hasRole('admin')
  const canCandidate = hasRole('candidate') || hasRole('admin')
  const [jobs, setJobs] = useState([])
  const [applications, setApplications] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const refreshJobs = useCallback(async () => {
    if (!supabaseConfigured) { setJobs([]); return [] }
    let query = supabase.from('jobs').select('*').order('created_at', { ascending: false })
    if (!canRecruiter) query = query.eq('status', 'open')
    const { data, error: queryError } = await query
    if (queryError) throw queryError
    const nextJobs = (data || []).map(toJob)
    setJobs(nextJobs)
    return nextJobs
  }, [canRecruiter])

  const refreshApplications = useCallback(async () => {
    if (!supabaseConfigured || !user || !profile) { setApplications([]); return [] }
    const select = 'id,job_id,candidate_id,cover_letter,status,created_at,job:jobs!applications_job_id_fkey(id,title,department,location,employment_type,status,description),candidate:profiles!applications_candidate_id_fkey(id,full_name,email)'
    const { data, error: queryError } = await supabase.from('applications').select(select).order('created_at', { ascending: false })
    if (queryError) throw queryError
    const nextApplications = (data || []).map(toApplication)
    setApplications(nextApplications)
    return nextApplications
  }, [profile, user])

  const refresh = useCallback(async () => {
    if (authLoading) return
    setLoading(true)
    setError('')
    try {
      await refreshJobs()
      await refreshApplications()
    } catch (requestError) {
      setError(requestError.message || 'Could not load RecruitFlow data.')
    } finally {
      setLoading(false)
    }
  }, [authLoading, refreshApplications, refreshJobs])

  useEffect(() => {
    let active = true
    Promise.resolve().then(() => { if (active) refresh() })
    return () => { active = false }
  }, [refresh])

  const runMutation = useCallback(async (request, success) => {
    if (!supabaseConfigured) return { ok: false, message: 'Supabase is not configured. Check src/.env.local and restart Vite.' }
    setError('')
    try {
      const { data, error: requestError } = await request
      if (requestError) throw requestError
      await success?.(data)
      return { ok: true, data }
    } catch (requestError) {
      const message = requestError.code === '23505'
        ? 'You have already applied for this job.'
        : requestError.message || 'The request could not be completed.'
      setError(message)
      return { ok: false, message }
    }
  }, [])

  const addJob = useCallback(async (details) => {
    if (!canRecruiter) return { ok: false, message: 'Recruiter access is required to post jobs.' }
    return runMutation(supabase.from('jobs').insert({
      recruiter_id: user.id,
      title: details.title.trim(),
      department: details.department.trim(),
      location: details.location.trim(),
      employment_type: details.type,
      status: details.status.toLowerCase(),
      description: details.description?.trim() || '',
    }).select().single(), refreshJobs)
  }, [canRecruiter, refreshJobs, runMutation, user])

  const updateJob = useCallback(async (jobId, changes) => {
    if (!canRecruiter) return { ok: false, message: 'Recruiter access is required to update jobs.' }
    const updates = {}
    if (changes.title !== undefined) updates.title = changes.title.trim()
    if (changes.department !== undefined) updates.department = changes.department.trim()
    if (changes.location !== undefined) updates.location = changes.location.trim()
    if (changes.type !== undefined) updates.employment_type = changes.type
    if (changes.status !== undefined) updates.status = changes.status.toLowerCase()
    if (changes.description !== undefined) updates.description = changes.description.trim()
    return runMutation(supabase.from('jobs').update(updates).eq('id', jobId), async () => { await refreshJobs(); await refreshApplications() })
  }, [canRecruiter, refreshApplications, refreshJobs, runMutation])

  const deleteJob = useCallback(async (jobId) => {
    if (!canRecruiter) return { ok: false, message: 'Recruiter access is required to delete jobs.' }
    return runMutation(
      supabase.from('jobs').delete().eq('id', jobId),
      async () => { await refreshJobs(); await refreshApplications() },
    )
  }, [canRecruiter, refreshApplications, refreshJobs, runMutation])

  const addApplication = useCallback(async ({ jobId, coverLetter = '' }) => {
    if (!canCandidate || !user) return { ok: false, message: 'Sign in with a candidate account to apply.' }
    return runMutation(supabase.from('applications').insert({ job_id: jobId, candidate_id: user.id, cover_letter: coverLetter.trim() }), refreshApplications)
  }, [canCandidate, refreshApplications, runMutation, user])

  const updateApplicationStatus = useCallback(async (applicationId, status, currentStatus) => {
    if (!canRecruiter) return { ok: false, message: 'Recruiter access is required to review applications.' }
    if (currentStatus && !canRecruiterTransition(currentStatus, status)) {
      return { ok: false, message: 'This application status transition is not allowed.' }
    }
    return runMutation(supabase.from('applications').update({ status: status.toLowerCase() }).eq('id', applicationId), refreshApplications)
  }, [canRecruiter, refreshApplications, runMutation])

  const withdrawApplication = useCallback(async (applicationId) => {
    if (!canCandidate || !user) return { ok: false, message: 'Sign in with a candidate account to withdraw an application.' }
    return runMutation(supabase.from('applications').delete().eq('id', applicationId), refreshApplications)
  }, [canCandidate, refreshApplications, runMutation, user])

  const value = useMemo(() => ({
    jobs, applications, loading, error, refresh, refreshJobs, refreshApplications,
    addJob, updateJob, deleteJob, addApplication, updateApplicationStatus, withdrawApplication,
    activeCandidateEmail: profile?.email || '',
    activeCandidateName: profile?.full_name || 'Candidate',
    profile,
  }), [jobs, applications, loading, error, refresh, refreshJobs, refreshApplications, addJob, updateJob, deleteJob, addApplication, updateApplicationStatus, withdrawApplication, profile])

  return <RecruitFlowDataContext.Provider value={value}>{children}</RecruitFlowDataContext.Provider>
}
