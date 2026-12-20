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
  return 'Pending'
}
