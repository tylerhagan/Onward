import { api, resetStore } from './client'

beforeEach(() => resetStore())

describe('mock api', () => {
  it('refuses to send while fields still need a person, and says how many', async () => {
    await expect(api.approveCase('muster')).rejects.toThrow('Decide the 3 open fields first.')
  })

  it('treats a deferred field as still open', async () => {
    await api.decideField('muster', 'discharge-date', { kind: 'accepted', value: '2026-12-22' })
    await api.decideField('muster', 'mobility', { kind: 'chose', value: 'With assistance' })
    await api.decideField('muster', 'equipment', { kind: 'deferred', remindAt: '16:00', note: 'Ask the ward' })
    await expect(api.approveCase('muster')).rejects.toThrow('Decide the last open field first.')
  })

  it('sends once every field is decided', async () => {
    await api.decideField('muster', 'discharge-date', { kind: 'accepted', value: '2026-12-22' })
    await api.decideField('muster', 'mobility', { kind: 'chose', value: 'With assistance' })
    await api.decideField('muster', 'equipment', { kind: 'added', value: 'Wheelchair, longer distances' })
    await expect(api.approveCase('muster')).resolves.toMatchObject({ status: 'sent' })
  })
})
