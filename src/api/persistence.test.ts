describe('demo state in sessionStorage', () => {
  beforeEach(() => {
    sessionStorage.clear()
    vi.resetModules()
  })

  // A fresh import of the client is what a page refresh does.
  const freshClient = () => import('./client')

  it('keeps decisions across a refresh', async () => {
    const before = await freshClient()
    await before.api.decideField('muster', 'equipment', { kind: 'added', value: 'Wheelchair' })
    expect(sessionStorage.getItem(before.STORAGE_KEY)).toContain('Wheelchair')

    vi.resetModules()
    const after = await freshClient()
    const muster = await after.api.getCase('muster')
    expect(muster.fields.find((f) => f.id === 'equipment')?.decision).toEqual({ kind: 'added', value: 'Wheelchair' })
  })

  it('starts from the example data when nothing is saved, or what is saved is unreadable', async () => {
    const { STORAGE_KEY } = await freshClient()
    sessionStorage.setItem(STORAGE_KEY, '{not json')
    vi.resetModules()
    const { api } = await freshClient()
    const muster = await api.getCase('muster')
    expect(muster.fields.every((f) => !f.decision)).toBe(true)
  })

  it('resets to the example data and forgets what was saved', async () => {
    const { api, resetStore, STORAGE_KEY } = await freshClient()
    await api.decideField('muster', 'equipment', { kind: 'noneNeeded' })
    resetStore()
    expect(sessionStorage.getItem(STORAGE_KEY)).toBeNull()
    expect((await api.getCase('muster')).fields.every((f) => !f.decision)).toBe(true)
  })
})
