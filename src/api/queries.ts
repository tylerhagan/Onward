import { queryOptions, useMutation, useQueryClient } from '@tanstack/react-query'
import type { Case, Decision, OverrideReason } from '../data/types'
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
      void qc.invalidateQueries({ queryKey: ['events'], exact: true })
    },
  })
}

/** Shared by every mutation that returns the updated case. */
const useCaseMutation = <TArgs>(caseId: string, fn: (args: TArgs) => Promise<Case>) => {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: fn,
    onSuccess: (updated: Case) => {
      qc.setQueryData(caseQuery(caseId).queryKey, updated)
      void qc.invalidateQueries({ queryKey: ['cases'], exact: true })
    },
  })
}

export const useApprovePlacementOption = (caseId: string) =>
  useCaseMutation(caseId, (optionId: string) => api.approvePlacementOption(caseId, optionId))

export const useSimulateOfferWithdrawn = (caseId: string) =>
  useCaseMutation(caseId, () => api.simulateOfferWithdrawn(caseId))

export const useRetryPage = (caseId: string) => useCaseMutation(caseId, () => api.retryPage(caseId))

export const useOverrideReason = (caseId: string) =>
  useCaseMutation(caseId, ({ fieldId, reason }: { fieldId: string; reason: OverrideReason }) =>
    api.setOverrideReason(caseId, fieldId, reason),
  )

export const useSkipPage = (caseId: string) => useCaseMutation(caseId, () => api.skipPage(caseId))

export const useApproveConfident = (caseId: string) => useCaseMutation(caseId, () => api.approveConfident(caseId))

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
