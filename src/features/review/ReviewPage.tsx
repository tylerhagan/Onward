import { PagePlaceholder } from '../../components/layout/PagePlaceholder'

export function ReviewPage() {
  return (
    <PagePlaceholder
      title="Full review"
      board="04 Full review"
      notes={[
        'Case bar with step chips on top; letter on the left with numbered highlights, fields on the right.',
        'Sections: Needs your check, Missing, Ready to approve (with “Approve all”).',
        'Footer: progress bar plus “Focus mode” and “Review and send”.',
      ]}
    />
  )
}
