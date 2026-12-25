import type { compileCertifiedResume } from '../../compile/tex-engine.mts';
import type { TexTools } from '../../compile/tex-tools.mts';
import type { DocumentMetadata } from '../../shared/utils.mts';
import type { convertLatexToHtml } from '../latex/converter.mts';

export interface SourceDocument {
  file: string;
  sourcePath: string;
  fileBasename: string;
  latexContent: string;
  sourceHash: string;
}

export interface ManifestEntry extends DocumentMetadata {
  id: string;
  filename: string;
  htmlPath: string;
  pdfPath?: string;
  lane: 'certified' | 'fuzzy';
  sourceHash: string;
  converter?: string | null;
  lastConverted: string;
}

export interface ConvertContext {
  latexDir: string;
  outputDir: string;
  tools: TexTools;
  compileCertified: typeof compileCertifiedResume;
  renderHtml: typeof convertLatexToHtml;
  requireCertified: boolean;
  messages: string[];
}
