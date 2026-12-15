import { useEffect } from 'react'

/** "Final review · H. Muster · Onward": what the page is, then whose, then the product. */
export const pageTitle = (...parts: (string | undefined)[]) => [...parts.filter(Boolean), 'Onward'].join(' · ')

/** Keep the browser tab and screen-reader page title in step with the screen. */
export function usePageTitle(...parts: (string | undefined)[]) {
  const title = pageTitle(...parts)
  useEffect(() => {
    document.title = title
  }, [title])
}
