/**
 * Builds a "contains" pattern for LIKE clauses declared with ESCAPE '\', so
 * that wildcards typed by the user are matched literally.
 */
export function likePattern(term: string): string {
  return `%${term.replace(/[\\%_]/g, '\\$&')}%`
}
