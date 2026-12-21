export function membershipsForLegacyRole(role) {
  if (role === 'admin') return ['candidate', 'recruiter', 'admin']
  if (role === 'recruiter') return ['candidate', 'recruiter']
  if (role === 'candidate') return ['candidate']
  return []
}

export function normalizeMemberships(rows, legacyRole) {
  const useAuthoritativeRows = Array.isArray(rows)
  const memberships = new Set(useAuthoritativeRows ? [] : membershipsForLegacyRole(legacyRole))

  for (const row of useAuthoritativeRows ? rows : []) {
    if (row?.role === 'candidate' || row?.role === 'recruiter' || row?.role === 'admin') {
      memberships.add(row.role)
    }
  }

  if (memberships.has('admin')) {
    memberships.add('candidate')
    memberships.add('recruiter')
  }

  return [...memberships]
}

export function hasMembership(memberships, role) {
  if (role === 'recruiter') {
    return memberships.includes('recruiter') || memberships.includes('admin')
  }
  if (role === 'candidate') {
    return memberships.includes('candidate') || memberships.includes('admin')
  }
  return memberships.includes(role)
}

