import { PagePlaceholder } from '../../components/layout/PagePlaceholder'

export function TimelinePage() {
  return (
    <PagePlaceholder
      title="Who leaves when."
      board="02 Timeline: who leaves when"
      notes={[
        'One row per patient: a bar from admission (clipped at the range start) to planned discharge.',
        'Black = time in hospital so far, grey = remaining stay, a node on the discharge date, a blue “Now” line.',
        'At-risk cases (discharge within 2 days, no confirmed place) turn the bar and node red.',
        'Counts at the top: at risk, needs you, on track. Footer calls out the most urgent risk with one action.',
      ]}
    />
  )
}
