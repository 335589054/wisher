import * as React from 'react';
function renderInline(text, keyPrefix) {
    const nodes = [];
    const tokenRegex = /(`[^`]+`|\*\*[^*]+\*\*|\*[^*]+\*|~~[^~]+~~|\[([^\]]+)\]\(([^)\s]+)\))/g;
    let lastIdx = 0;
    let match;
    let idx = 0;
    while ((match = tokenRegex.exec(text)) !== null) {
        if (match.index > lastIdx) {
            nodes.push(text.slice(lastIdx, match.index));
        }
        const token = match[0];
        const key = `${keyPrefix}-${idx++}`;
        if (token.startsWith('`') && token.endsWith('`')) {
            nodes.push(React.createElement('code', { key }, token.slice(1, -1)));
        }
        else if (token.startsWith('**') && token.endsWith('**')) {
            nodes.push(React.createElement('strong', { key }, renderInline(token.slice(2, -2), `${key}-b`)));
        }
        else if (token.startsWith('*') && token.endsWith('*')) {
            nodes.push(React.createElement('em', { key }, renderInline(token.slice(1, -1), `${key}-i`)));
        }
        else if (token.startsWith('~~') && token.endsWith('~~')) {
            nodes.push(React.createElement('del', { key }, renderInline(token.slice(2, -2), `${key}-d`)));
        }
        else if (match[2] !== undefined && match[3] !== undefined) {
            const href = match[3];
            const safeHref = /^(https?:|mailto:|#|\.|\/)/i.test(href) ? href : '#';
            nodes.push(React.createElement('a', {
                key,
                href: safeHref,
                target: safeHref.startsWith('http') ? '_blank' : undefined,
                rel: safeHref.startsWith('http') ? 'noopener noreferrer' : undefined,
                style: { color: '#7c3aed', textDecoration: 'underline' },
            }, match[2]));
        }
        else {
            nodes.push(token);
        }
        lastIdx = match.index + token.length;
    }
    if (lastIdx < text.length) {
        nodes.push(text.slice(lastIdx));
    }
    return nodes;
}
function splitTableRow(line) {
    const trimmed = line.trim().replace(/^\|/, '').replace(/\|$/, '');
    return trimmed.split('|').map((cell) => cell.trim());
}
function isTableSeparator(line) {
    const trimmed = line.trim();
    return /^\|?[\s:-]+\|[\s|:-]*$/.test(trimmed);
}
export function MarkdownPreview({ content }) {
    const lines = String(content ?? '').replace(/\r\n/g, '\n').split('\n');
    const elements = [];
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
            const codeLines = [];
            i += 1;
            while (i < lines.length && !lines[i].trim().startsWith('```')) {
                codeLines.push(lines[i]);
                i += 1;
            }
            if (i < lines.length)
                i += 1;
            elements.push(React.createElement("pre", { key: `code-${blockKey++}`, "data-lang": lang || undefined },
                React.createElement("code", null, codeLines.join('\n'))));
            continue;
        }
        // Heading
        const headingMatch = /^(#{1,6})\s+(.+)$/.exec(line);
        if (headingMatch) {
            const level = headingMatch[1].length;
            const tag = `h${level}`;
            elements.push(React.createElement(tag, { key: `h-${blockKey++}` }, renderInline(headingMatch[2], `h-${blockKey}`)));
            i += 1;
            continue;
        }
        // Horizontal rule
        if (/^\s*([-*_])\1{2,}\s*$/.test(line)) {
            elements.push(React.createElement("hr", { key: `hr-${blockKey++}`, style: { border: 'none', borderTop: '1px solid var(--dsw-alias-border-l1, rgba(128,128,128,0.22))', margin: '10px 0' } }));
            i += 1;
            continue;
        }
        // Table
        if (line.includes('|') && i + 1 < lines.length && isTableSeparator(lines[i + 1])) {
            const headers = splitTableRow(line);
            i += 2;
            const rows = [];
            while (i < lines.length && lines[i].includes('|') && lines[i].trim() !== '') {
                rows.push(splitTableRow(lines[i]));
                i += 1;
            }
            const key = `tbl-${blockKey++}`;
            elements.push(React.createElement("div", { key: key, className: "wisher-md-table-wrap" },
                React.createElement("table", null,
                    React.createElement("thead", null,
                        React.createElement("tr", null, headers.map((h, ci) => (React.createElement("th", { key: `${key}-th-${ci}` }, renderInline(h, `${key}-th-${ci}`)))))),
                    React.createElement("tbody", null, rows.map((row, ri) => (React.createElement("tr", { key: `${key}-tr-${ri}` }, headers.map((_, ci) => (React.createElement("td", { key: `${key}-td-${ri}-${ci}` }, renderInline(row[ci] ?? '', `${key}-td-${ri}-${ci}`)))))))))));
            continue;
        }
        // Blockquote
        if (line.trimStart().startsWith('>')) {
            const quoteLines = [];
            while (i < lines.length && lines[i].trimStart().startsWith('>')) {
                quoteLines.push(lines[i].replace(/^\s*>\s?/, ''));
                i += 1;
            }
            const key = `bq-${blockKey++}`;
            elements.push(React.createElement("blockquote", { key: key }, quoteLines.map((ql, qi) => (React.createElement("p", { key: `${key}-${qi}` }, renderInline(ql, `${key}-${qi}`))))));
            continue;
        }
        // Unordered or task list
        if (/^\s*[-*+]\s+/.test(line)) {
            const items = [];
            while (i < lines.length && /^\s*[-*+]\s+/.test(lines[i])) {
                items.push(lines[i].replace(/^\s*[-*+]\s+/, ''));
                i += 1;
            }
            const key = `ul-${blockKey++}`;
            elements.push(React.createElement("ul", { key: key }, items.map((item, idx) => {
                const taskMatch = /^\[([ xX])\]\s+(.*)$/.exec(item);
                if (taskMatch) {
                    const checked = taskMatch[1].toLowerCase() === 'x';
                    return (React.createElement("li", { key: `${key}-${idx}`, style: { listStyle: 'none', marginLeft: '-16px' } },
                        React.createElement("span", { style: { marginRight: '6px' } }, checked ? '☑' : '☐'),
                        renderInline(taskMatch[2], `${key}-${idx}`)));
                }
                return React.createElement("li", { key: `${key}-${idx}` }, renderInline(item, `${key}-${idx}`));
            })));
            continue;
        }
        // Ordered list
        if (/^\s*\d+\.\s+/.test(line)) {
            const items = [];
            while (i < lines.length && /^\s*\d+\.\s+/.test(lines[i])) {
                items.push(lines[i].replace(/^\s*\d+\.\s+/, ''));
                i += 1;
            }
            const key = `ol-${blockKey++}`;
            elements.push(React.createElement("ol", { key: key }, items.map((item, idx) => (React.createElement("li", { key: `${key}-${idx}` }, renderInline(item, `${key}-${idx}`))))));
            continue;
        }
        // Paragraph (coalesce contiguous plain lines)
        const paraLines = [];
        while (i < lines.length &&
            lines[i].trim() !== '' &&
            !/^```/.test(lines[i].trim()) &&
            !/^(#{1,6})\s+/.test(lines[i]) &&
            !lines[i].trimStart().startsWith('>') &&
            !/^\s*[-*+]\s+/.test(lines[i]) &&
            !/^\s*\d+\.\s+/.test(lines[i]) &&
            !/^\s*([-*_])\1{2,}\s*$/.test(lines[i])) {
            paraLines.push(lines[i]);
            i += 1;
        }
        const key = `p-${blockKey++}`;
        elements.push(React.createElement("p", { key: key }, renderInline(paraLines.join(' '), key)));
    }
    return React.createElement("div", { className: "wisher-md-preview" }, elements);
}
