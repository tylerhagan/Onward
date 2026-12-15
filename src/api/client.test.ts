import { api, resetStore } from './client'

beforeEach(() => resetStore())

const decideAll = async () => {
  await api.decideField('muster', 'discharge-date', { kind: 'accepted', value: '22.12.2026' })
  await api.decideField('muster', 'mobility', { kind: 'chose', value: 'With assistance' })
  await api.decideField('muster', 'equipment', { kind: 'added', value: 'Wheelchair, longer distances' })
}

describe('mock api', () => {
  it('refuses to send while fields still need a person, and says how many', async () => {
    await expect(api.approveCase('muster', ['rehaklinik-am-see'])).rejects.toThrow('Decide the 3 open fields first.')
  })

  it('treats a deferred field as still open', async () => {
    await api.decideField('muster', 'discharge-date', { kind: 'accepted', value: '22.12.2026' })
    await api.decideField('muster', 'mobility', { kind: 'chose', value: 'With assistance' })
    await api.decideField('muster', 'equipment', { kind: 'deferred', remindAt: '16:00', note: 'Ask the ward' })
    await expect(api.approveCase('muster', ['rehaklinik-am-see'])).rejects.toThrow('Decide the last open field first.')
  })

  it('refuses to send to nobody, or to a provider the agent did not match', async () => {
    await decideAll()
    await expect(api.approveCase('muster', [])).rejects.toThrow('Choose at least one provider')
    await expect(api.approveCase('muster', ['rehaklinik-am-see', 'somewhere-else'])).rejects.toThrow(
      'Only matched providers',
    )
  })

  it('sends once every field is decided, and records who it went to', async () => {
    await decideAll()
    const sent = await api.approveCase('muster', ['rehaklinik-am-see', 'geriatriezentrum-nord', 'reha-lindenhof'])
    expect(sent).toMatchObject({ status: 'sent', summary: 'Sent to 3 providers', providers: { contacted: 3 } })
    expect(sent.steps.every((s) => s.state === 'done')).toBe(true)
    expect(sent.steps.at(-1)?.detail).toBe('Sent to 3 providers')
  })
})
