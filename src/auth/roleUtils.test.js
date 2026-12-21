import { describe, expect, it } from 'vitest'
import { hasMembership, membershipsForLegacyRole, normalizeMemberships } from './roleUtils'

describe('roleUtils', () => {
  it('uses admin, recruiter, candidate precedence for legacy compatibility', () => {
    expect(membershipsForLegacyRole('admin')).toEqual(['candidate', 'recruiter', 'admin'])
    expect(membershipsForLegacyRole('recruiter')).toEqual(['candidate', 'recruiter'])
    expect(membershipsForLegacyRole('candidate')).toEqual(['candidate'])
  })

  it('ensures an admin retains candidate and recruiter capabilities', () => {
    const memberships = normalizeMemberships([{ role: 'admin' }], 'candidate')
    expect(hasMembership(memberships, 'admin')).toBe(true)
    expect(hasMembership(memberships, 'recruiter')).toBe(true)
    expect(hasMembership(memberships, 'candidate')).toBe(true)
  })

  it('does not invent memberships without a legacy role or membership row', () => {
    expect(normalizeMemberships([], null)).toEqual([])
  })

  it('does not let a stale legacy role override authoritative membership rows', () => {
    expect(normalizeMemberships([{ role: 'candidate' }], 'recruiter')).toEqual(['candidate'])
  })
})

