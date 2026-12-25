export interface DocumentMetadata {
  title: string;
  author: string;
  date: string;
}

/**
 * Extracts metadata from LaTeX document
 */
export function extractMetadata(latexContent: string): DocumentMetadata {
  const readField = (name: string) =>
    latexContent.match(new RegExp(String.raw`\\${name}\{([^}]+)\}`))?.[1];

  return {
    title: readField('title') ?? 'Untitled Document',
    author: readField('author') ?? 'Unknown Author',
    date: readField('date') ?? new Date().toISOString().split('T')[0],
  };
}
