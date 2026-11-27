const NAMED_ENTITIES: Record<string, string> = {
  '&amp;': '&',
  '&lt;': '<',
  '&gt;': '>',
  '&quot;': '"',
  '&#39;': "'",
  '&apos;': "'",
  '&nbsp;': ' ',
  '&ndash;': '-',
  '&mdash;': '—',
  '&bull;': '•',
  '&hellip;': '...',
}

/**
 * Converts HTML job descriptions into clean, token-efficient plaintext
 * while preserving paragraph and list line breaks.
 */
export function stripHtmlToPlainText(html: string): string {
  if (!html) return ''

  let text = html
    // Remove script/style blocks completely
    .replace(/<(script|style)[^>]*>[\s\S]*?<\/\1>/gi, ' ')
    // Convert structural block/list tags into newlines
    .replace(/<\s*br\s*\/?>/gi, '\n')
    .replace(/<\/\s*(p|div|section|article|h[1-6]|tr|blockquote)\s*>/gi, '\n\n')
    .replace(/<\s*li[^>]*>/gi, '\n• ')
    .replace(/<\/\s*(ul|ol|li)\s*>/gi, '\n')
    // Strip all remaining HTML tags
    .replace(/<[^>]+>/g, ' ')

  // Decode named and numeric HTML entities
  text = text
    .replace(/&[a-zA-Z]+;/g, (entity) => NAMED_ENTITIES[entity.toLowerCase()] ?? ' ')
    .replace(/&#(\d+);/g, (_, dec) => String.fromCharCode(Number(dec)))
    .replace(/&#x([0-9a-fA-F]+);/g, (_, hex) => String.fromCharCode(parseInt(hex, 16)))

  // Collapse excess whitespace while keeping clean paragraph breaks
  return text
    .replace(/[ \t\f\v]+/g, ' ')
    .replace(/ *\n */g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
}

export function filterJobsByRoles<T extends { title: string; description: string }>(
  jobs: T[],
  targetRoles: string[],
  limit = 30
): T[] {
  const keywords = Array.from(
    new Set(
      targetRoles
        .flatMap((role) => role.split(/[\s,/()-]+/))
        .map((term) => term.trim().toLowerCase())
        .filter((term) => term.length >= 3)
    )
  )

  if (keywords.length === 0) {
    return jobs.slice(0, limit)
  }

  const matched = jobs.filter((job) => {
    const haystack = `${job.title} ${job.description}`.toLowerCase()
    return keywords.some((kw) => haystack.includes(kw))
  })

  return matched.slice(0, limit)
}