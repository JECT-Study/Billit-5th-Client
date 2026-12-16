import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';

import { marked } from 'marked';

import {
  CURRENT_TERMS_VERSIONS,
  SPLIT_TERMS_DOCUMENTS,
  SPLIT_TERMS_TITLES,
  type TermsKind,
} from './termsVersions';

const CONTENT_DIRECTORY = path.join(process.cwd(), 'content/terms');

export type TermsPage =
  | { type: 'document'; title: string; html: string }
  | {
      type: 'index';
      title: string;
      links: { href: string; title: string }[];
    };

// 종류별 폴더에는 v1.md 또는 문서가 나뉜 v1 폴더가 있다.
function getVersions(kind: TermsKind) {
  return readdirSync(path.join(CONTENT_DIRECTORY, kind))
    .map((name) => name.replace(/\.md$/, ''))
    .filter((name) => /^v\d+$/.test(name));
}

export function getTermsPaths(): string[][] {
  return (Object.keys(CURRENT_TERMS_VERSIONS) as TermsKind[]).flatMap((kind) =>
    getVersions(kind).flatMap((version) =>
      kind in SPLIT_TERMS_TITLES
        ? [
            [kind, version],
            ...SPLIT_TERMS_DOCUMENTS.map((document) => [
              kind,
              version,
              document,
            ]),
          ]
        : [[kind, version]],
    ),
  );
}

function readDocument(segments: readonly string[]) {
  const markdown = readFileSync(
    `${path.join(CONTENT_DIRECTORY, ...segments)}.md`,
    'utf8',
  ).replace(/^<!--[\s\S]*?-->\s*/, '');
  const title = /^# (.+)$/m.exec(markdown)?.[1] ?? 'Billit 약관';
  const html = marked
    .parse(markdown, { async: false })
    .replaceAll('<table>', '<div class="terms-table"><table>')
    .replaceAll('</table>', '</table></div>');
  return { title, html };
}

export function getTermsPage(segments: readonly string[]): TermsPage | null {
  const pathname = segments.join('/');
  if (!getTermsPaths().some((item) => item.join('/') === pathname)) return null;

  const indexTitle = SPLIT_TERMS_TITLES[segments[0] as TermsKind];
  if (indexTitle && segments.length === 2) {
    return {
      type: 'index',
      title: indexTitle,
      links: SPLIT_TERMS_DOCUMENTS.map((document) => ({
        href: `/terms/${pathname}/${document}`,
        title: readDocument([...segments, document]).title,
      })),
    };
  }
  return { type: 'document', ...readDocument(segments) };
}
