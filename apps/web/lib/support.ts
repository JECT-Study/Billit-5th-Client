import { readMarkdown, renderMarkdown } from './markdown';

export function getSupportHtml(name: 'support' | 'delete-account') {
  return renderMarkdown(readMarkdown('support', name));
}
