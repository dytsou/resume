/**
 * Extracts metadata from LaTeX document
 */
export function extractMetadata(latexContent) {
  const readField = (name) =>
    latexContent.match(new RegExp(String.raw`\\${name}\{([^}]+)\}`))?.[1];

  return {
    title: readField('title') ?? 'Untitled Document',
    author: readField('author') ?? 'Unknown Author',
    date: readField('date') ?? new Date().toISOString().split('T')[0],
  };
}
