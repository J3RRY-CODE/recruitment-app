import { describe, expect, it } from 'vitest'
import { canRecruiterTransition, normalizeApplicationStatus } from './applicationTransitions'

describe('applicationTransitions', () => {
  it('allows normal pending recruiter transitions', () => {
    expect(canRecruiterTransition('Pending', 'Shortlisted')).toBe(true)
    expect(canRecruiterTransition('Pending', 'Rejected')).toBe(true)
  })

  it('allows shortlisted recruiters to reject or hire', () => {
    expect(canRecruiterTransition('Shortlisted', 'Rejected')).toBe(true)
    expect(canRecruiterTransition('Shortlisted', 'Hired')).toBe(true)
  })

  it('blocks terminal and backwards transitions', () => {
    expect(canRecruiterTransition('Rejected', 'Pending')).toBe(false)
    expect(canRecruiterTransition('Hired', 'Rejected')).toBe(false)
    expect(canRecruiterTransition('Pending', 'Hired')).toBe(false)
  })

  it('preserves withdrawn normalization for future migration compatibility', () => {
    expect(normalizeApplicationStatus('withdrawn')).toBe('Withdrawn')
  })
})
