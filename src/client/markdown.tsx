import * as React from 'react';

function renderInline(text: string, keyPrefix: string): React.ReactNode[] {
  const nodes: React.ReactNode[] = [];
  const tokenRegex = /(`[^`]+`|\*\*[^*]+\*\*|\*[^*]+\*|~~[^~]+~~|\[([^\]]+)\]\(([^)\s]+)\))/g;
  let lastIdx = 0;
  let match: RegExpExecArray | null;
  let idx = 0;

  while ((match = tokenRegex.exec(text)) !== null) {
    if (match.index > lastIdx) {
      nodes.push(text.slice(lastIdx, match.index));
    }
    const token = match[0];
    const key = `${keyPrefix}-${idx++}`;
    if (token.startsWith('`') && token.endsWith('`')) {
      nodes.push(React.createElement('code', { key }, token.slice(1, -1)));
    } else if (token.startsWith('**') && token.endsWith('**')) {
      nodes.push(React.createElement('strong', { key }, renderInline(token.slice(2, -2), `${key}-b`)));
    } else if (token.startsWith('*') && token.endsWith('*')) {
      nodes.push(React.createElement('em', { key }, renderInline(token.slice(1, -1), `${key}-i`)));
    } else if (token.startsWith('~~') && token.endsWith('~~')) {
      nodes.push(React.createElement('del', { key }, renderInline(token.slice(2, -2), `${key}-d`)));
    } else if (match[2] !== undefined && match[3] !== undefined) {
      const href = match[3];
      const safeHref = /^(https?:|mailto:|#|\.|\/)/i.test(href) ? href : '#';
      nodes.push(
        React.createElement(
          'a',
          {
            key,
            href: safeHref,
            target: safeHref.startsWith('http') ? '_blank' : undefined,
            rel: safeHref.startsWith('http') ? 'noopener noreferrer' : undefined,
            style: { color: '#7c3aed', textDecoration: 'underline' },
          },
          match[2],
        ),
      );
    } else {
      nodes.push(token);
    }
    lastIdx = match.index + token.length;
  }

  if (lastIdx < text.length) {
    nodes.push(text.slice(lastIdx));
  }
  return nodes;
}

function splitTableRow(line: string): string[] {
  const trimmed = line.trim().replace(/^\|/, '').replace(/\|$/, '');
  return trimmed.split('|').map((cell) => cell.trim());
}

function isTableSeparator(line: string): boolean {
  const trimmed = line.trim();
  return /^\|?[\s:-]+\|[\s|:-]*$/.test(trimmed);
}

export function MarkdownPreview({ content }: { content: string }) {
  const lines = String(content ?? '').replace(/\r\n/g, '\n').split('\n');
  const elements: React.ReactNode[] = [];
  let i = 0;
  let blockKey = 0;

  while (i < lines.length) {
    const line = lines[i];

    // Blank line
    if (line.trim() === '') {
      i += 1;
      continue;
    }

    // Fenced code block
    const fenceMatch = /^```([^\s`]*)\s*$/.exec(line.trim());
    if (fenceMatch) {
      const lang = fenceMatch[1] || '';
      const codeLines: string[] = [];
      i += 1;
      while (i < lines.length && !lines[i].trim().startsWith('```')) {
        codeLines.push(lines[i]);
        i += 1;
      }
      if (i < lines.length) i += 1;
      elements.push(
        <pre key={`code-${blockKey++}`} data-lang={lang || undefined}>
          <code>{codeLines.join('\n')}</code>
        </pre>,
      );
      continue;
    }

    // Heading
    const headingMatch = /^(#{1,6})\s+(.+)$/.exec(line);
    if (headingMatch) {
      const level = headingMatch[1].length;
      const tag = (`h${level}` as 'h1' | 'h2' | 'h3' | 'h4' | 'h5' | 'h6');
      elements.push(
        React.createElement(tag, { key: `h-${blockKey++}` }, renderInline(headingMatch[2], `h-${blockKey}`)),
      );
      i += 1;
      continue;
    }

    // Horizontal rule
    if (/^\s*([-*_])\1{2,}\s*$/.test(line)) {
      elements.push(<hr key={`hr-${blockKey++}`} style={{ border: 'none', borderTop: '1px solid var(--dsw-alias-border-l1, rgba(128,128,128,0.22))', margin: '10px 0' }} />);
      i += 1;
      continue;
    }

    // Table
    if (line.includes('|') && i + 1 < lines.length && isTableSeparator(lines[i + 1])) {
      const headers = splitTableRow(line);
      i += 2;
      const rows: string[][] = [];
      while (i < lines.length && lines[i].includes('|') && lines[i].trim() !== '') {
        rows.push(splitTableRow(lines[i]));
        i += 1;
      }
      const key = `tbl-${blockKey++}`;
      elements.push(
        <div key={key} className="wisher-md-table-wrap">
          <table>
            <thead>
              <tr>
                {headers.map((h, ci) => (
                  <th key={`${key}-th-${ci}`}>{renderInline(h, `${key}-th-${ci}`)}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((row, ri) => (
                <tr key={`${key}-tr-${ri}`}>
                  {headers.map((_, ci) => (
                    <td key={`${key}-td-${ri}-${ci}`}>{renderInline(row[ci] ?? '', `${key}-td-${ri}-${ci}`)}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>,
      );
      continue;
    }

    // Blockquote
    if (line.trimStart().startsWith('>')) {
      const quoteLines: string[] = [];
      while (i < lines.length && lines[i].trimStart().startsWith('>')) {
        quoteLines.push(lines[i].replace(/^\s*>\s?/, ''));
        i += 1;
      }
      const key = `bq-${blockKey++}`;
      elements.push(
        <blockquote key={key}>
          {quoteLines.map((ql, qi) => (
            <p key={`${key}-${qi}`}>{renderInline(ql, `${key}-${qi}`)}</p>
          ))}
        </blockquote>,
      );
      continue;
    }

    // Unordered or task list
    if (/^\s*[-*+]\s+/.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^\s*[-*+]\s+/.test(lines[i])) {
        items.push(lines[i].replace(/^\s*[-*+]\s+/, ''));
        i += 1;
      }
      const key = `ul-${blockKey++}`;
      elements.push(
        <ul key={key}>
          {items.map((item, idx) => {
            const taskMatch = /^\[([ xX])\]\s+(.*)$/.exec(item);
            if (taskMatch) {
              const checked = taskMatch[1].toLowerCase() === 'x';
              return (
                <li key={`${key}-${idx}`} style={{ listStyle: 'none', marginLeft: '-16px' }}>
                  <span style={{ marginRight: '6px' }}>{checked ? '☑' : '☐'}</span>
                  {renderInline(taskMatch[2], `${key}-${idx}`)}
                </li>
              );
            }
            return <li key={`${key}-${idx}`}>{renderInline(item, `${key}-${idx}`)}</li>;
          })}
        </ul>,
      );
      continue;
    }

    // Ordered list
    if (/^\s*\d+\.\s+/.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^\s*\d+\.\s+/.test(lines[i])) {
        items.push(lines[i].replace(/^\s*\d+\.\s+/, ''));
        i += 1;
      }
      const key = `ol-${blockKey++}`;
      elements.push(
        <ol key={key}>
          {items.map((item, idx) => (
            <li key={`${key}-${idx}`}>{renderInline(item, `${key}-${idx}`)}</li>
          ))}
        </ol>,
      );
      continue;
    }

    // Paragraph (coalesce contiguous plain lines)
    const paraLines: string[] = [];
    while (
      i < lines.length &&
      lines[i].trim() !== '' &&
      !/^```/.test(lines[i].trim()) &&
      !/^(#{1,6})\s+/.test(lines[i]) &&
      !lines[i].trimStart().startsWith('>') &&
      !/^\s*[-*+]\s+/.test(lines[i]) &&
      !/^\s*\d+\.\s+/.test(lines[i]) &&
      !/^\s*([-*_])\1{2,}\s*$/.test(lines[i])
    ) {
      paraLines.push(lines[i]);
      i += 1;
    }
    const key = `p-${blockKey++}`;
    elements.push(<p key={key}>{renderInline(paraLines.join(' '), key)}</p>);
  }

  return <div className="wisher-md-preview">{elements}</div>;
}
