export const APPLICATION_STATUSES = ['Pending', 'Shortlisted', 'Rejected', 'Hired']

export function normalizeApplicationStatus(status = '') {
  const value = status.toLowerCase().replaceAll('_', ' ').trim()
  if (value === 'submitted' || value === 'under review') return 'Pending'
  if (value === 'interview') return 'Shortlisted'
  if (value === 'offer') return 'Hired'
  if (value === 'pending') return 'Pending'
  if (value === 'shortlisted') return 'Shortlisted'
  if (value === 'rejected') return 'Rejected'
  if (value === 'hired') return 'Hired'
  if (value === 'withdrawn') return 'Withdrawn'
  return 'Pending'
}

export function canRecruiterTransition(currentStatus, nextStatus) {
  const current = normalizeApplicationStatus(currentStatus).toLowerCase()
  const next = normalizeApplicationStatus(nextStatus).toLowerCase()

  if (current === 'pending') {
    return next === 'shortlisted' || next === 'rejected'
  }
  if (current === 'shortlisted') {
    return next === 'rejected' || next === 'hired'
  }
  return false
}
