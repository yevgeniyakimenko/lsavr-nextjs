/**
 * Cleans surrounding brackets, quotes, and sentence punctuation from a candidate URL
 * without breaking balanced parentheses, brackets, or braces in query strings and paths.
 */
export function cleanCandidateUrl(candidate: string): string {
  let cleaned = candidate.replace(/[\u200B-\u200D\uFEFF]/g, '').trim()

  while (true) {
    const prev = cleaned
    cleaned = cleaned
      .replace(/[.,;:!?\u3002\uFF0C\u3001\uFF01\uFF1F]+$/, '')
      .replace(/^[<({["'`“”‘’«»‹›¿¡「『【（]+|[>"'`“”‘’«»‹›」』】）]+$/gu, '')
      .replace(/[.,;:!?\u3002\uFF0C\u3001\uFF01\uFF1F]+$/, '')
      .trim()

    if (cleaned.endsWith(')')) {
      const openCount = (cleaned.match(/\(/g) || []).length
      const closeCount = (cleaned.match(/\)/g) || []).length
      if (closeCount > openCount) {
        cleaned = cleaned
          .slice(0, -1)
          .replace(/[.,;:!?\u3002\uFF0C\u3001\uFF01\uFF1F]+$/, '')
          .trim()
      }
    }
    if (cleaned.endsWith(']')) {
      const openCount = (cleaned.match(/\[/g) || []).length
      const closeCount = (cleaned.match(/\]/g) || []).length
      if (closeCount > openCount) {
        cleaned = cleaned
          .slice(0, -1)
          .replace(/[.,;:!?\u3002\uFF0C\u3001\uFF01\uFF1F]+$/, '')
          .trim()
      }
    }
    if (cleaned.endsWith('}')) {
      const openCount = (cleaned.match(/\{/g) || []).length
      const closeCount = (cleaned.match(/\}/g) || []).length
      if (closeCount > openCount) {
        cleaned = cleaned
          .slice(0, -1)
          .replace(/[.,;:!?\u3002\uFF0C\u3001\uFF01\uFF1F]+$/, '')
          .trim()
      }
    }

    if (cleaned === prev) {
      break
    }
  }

  return cleaned
}

export default cleanCandidateUrl
