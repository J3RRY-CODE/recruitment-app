import { useContext } from 'react'
import { RecruitFlowDataContext } from './RecruitFlowDataContext'

export function useRecruitFlowData() {
  const context = useContext(RecruitFlowDataContext)
  if (!context) throw new Error('useRecruitFlowData must be used within RecruitFlowDataProvider')
  return context
}
