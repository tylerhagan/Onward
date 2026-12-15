/**
 * Onward logo: a circle split by a forward chevron (the mark) plus the wordmark.
 * Designed by Tyler Hagan. The wordmark uses currentColor so it follows the text colour.
 */
export function Logo({ height = 24, title = 'Onward' }: { height?: number; title?: string }) {
  return (
    <svg role="img" aria-label={title} height={height} viewBox="0 0 435 100">
      <path
        fill="#245FFF"
        d="M36 2 A50 50 0 0 0 36 98 Q38 98.6 39.2 97 L68 55 Q71.5 50 68 45 L39.2 3 Q38 1.4 36 2 Z M60 1.01 A50 50 0 0 1 60 98.99 Q56.1 98.2 58.2 95.1 L84 57.5 Q89.2 50 84 42.5 L58.2 4.9 Q56.1 1.8 60 1.01 Z"
      />
      <path
        fill="currentColor"
        fillRule="evenodd"
        d="M147 17 C191 17 191 83 147 83 C103 83 103 17 147 17 Z M147 30 C124 30 124 70 147 70 C170 70 170 30 147 30 Z
M185 82 V34 H198 V40 C205 29 229 30 229 52 V82 H215 V55 C215 41 199 42 199 55 V82 Z
M232 34 H246 L253 63 L262 34 H273 L282 63 L289 34 H303 L289 82 H276 L267.5 55 L259 82 H246 Z
M304 46 C310 27 347 28 347 52 V82 H334 L333.5 77 C325 88 303 84 303 69 Q303 53 333.5 53 C334 42 320 41 316 50 Z M333.5 61 Q316 61 316 68 C316 76 333.5 75 333.5 63 Z
M353 82 V34 H366 V42 Q371 31 383 33 V46 Q367 44 367 59 V82 Z
M420 18 H434 V82 H421 V76 C410 90 384 83 384 58 C384 33 408 26 420 39 Z M409 45 C394 45 394 71 409 71 C424 71 424 45 409 45 Z"
      />
    </svg>
  )
}

export function LogoMark({ size = 24 }: { size?: number }) {
  return (
    <svg aria-hidden width={size} height={size} viewBox="0 0 100 100">
      <path
        fill="#245FFF"
        d="M36 2 A50 50 0 0 0 36 98 Q38 98.6 39.2 97 L68 55 Q71.5 50 68 45 L39.2 3 Q38 1.4 36 2 Z M60 1.01 A50 50 0 0 1 60 98.99 Q56.1 98.2 58.2 95.1 L84 57.5 Q89.2 50 84 42.5 L58.2 4.9 Q56.1 1.8 60 1.01 Z"
      />
    </svg>
  )
}
