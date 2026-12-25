/**
 * Content-hash binder for convert dual-lane.
 */

import { createHash } from 'node:crypto';

export function hashSourceContent(content: string | Buffer) {
  return createHash('sha256').update(content).digest('hex');
}
