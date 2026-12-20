import { describe, expect, it } from 'vitest'
import { APPLICATION_STATUSES, normalizeApplicationStatus } from './statusUtils'

describe('normalizeApplicationStatus', () => {
  it('maps legacy statuses to the current workflow', () => {
    expect(normalizeApplicationStatus('submitted')).toBe('Pending')
    expect(normalizeApplicationStatus('under_review')).toBe('Pending')
    expect(normalizeApplicationStatus('interview')).toBe('Shortlisted')
    expect(normalizeApplicationStatus('offer')).toBe('Hired')
  })

  it('preserves current workflow statuses', () => {
    for (const status of APPLICATION_STATUSES) {
      expect(normalizeApplicationStatus(status)).toBe(status)
    }
  })

  it('fails safely to pending for unknown values', () => {
    expect(normalizeApplicationStatus('unknown')).toBe('Pending')
  })
})
