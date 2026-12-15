import { queryOptions, useMutation, useQueryClient } from '@tanstack/react-query'
import type { Decision } from '../data/types'
import { api } from './client'

export const casesQuery = () => queryOptions({ queryKey: ['cases'], queryFn: api.listCases })

export const caseQuery = (id: string) => queryOptions({ queryKey: ['cases', id], queryFn: () => api.getCase(id) })

/** The agent log polls, the way a live activity feed would. */
export const eventsQuery = () =>
  queryOptions({ queryKey: ['events'], queryFn: api.listEvents, refetchInterval: 10_000 })

export const useDecideField = (caseId: string) => {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ fieldId, decision }: { fieldId: string; decision: Decision }) =>
      api.decideField(caseId, fieldId, decision),
    onSuccess: (updated) => {
      qc.setQueryData(caseQuery(caseId).queryKey, updated)
      void qc.invalidateQueries({ queryKey: ['cases'], exact: true })
    },
  })
}

export const useApproveCase = (caseId: string) => {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (recipientIds: string[]) => api.approveCase(caseId, recipientIds),
    onSuccess: (updated) => {
      qc.setQueryData(caseQuery(caseId).queryKey, updated)
      void qc.invalidateQueries({ queryKey: ['cases'], exact: true })
    },
  })
}
