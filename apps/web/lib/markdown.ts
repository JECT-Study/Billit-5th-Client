import { readFileSync } from 'node:fs';
import path from 'node:path';

import { marked } from 'marked';

export const CONTENT_DIRECTORY = path.join(process.cwd(), 'content');

export function readMarkdown(...segments: string[]) {
  return readFileSync(
    `${path.join(CONTENT_DIRECTORY, ...segments)}.md`,
    'utf8',
  ).replace(/^<!--[\s\S]*?-->\s*/, '');
}

export function renderMarkdown(markdown: string) {
  return marked
    .parse(markdown, { async: false })
    .replaceAll('<table>', '<div class="terms-table"><table>')
    .replaceAll('</table>', '</table></div>');
}
