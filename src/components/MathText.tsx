import React from 'react';
import katex from 'katex';

interface MathTextProps {
  text: string;
  className?: string;
}

const MEB_MACROS: Record<string, string> = {
  '\\mebtri': '\\widehat{#1}',
  '\\mebang': 'm(\\widehat{#1})',
  '\\mebarea': 'A(\\widehat{#1})',
  '\\mebarc': '\\widehat{#1}',
};

interface Segment {
  kind: 'text' | 'bold' | 'inline-math' | 'block-math';
  content: string;
}

function tokenize(input: string): Segment[] {
  const segments: Segment[] = [];
  const regex = /(\$\$[\s\S]+?\$\$|\$[^$\n]+?\$|\*\*[^*\n]+?\*\*)/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = regex.exec(input)) !== null) {
    if (match.index > lastIndex) {
      segments.push({ kind: 'text', content: input.slice(lastIndex, match.index) });
    }
    const token = match[0];
    if (token.startsWith('$$') && token.endsWith('$$')) {
      segments.push({ kind: 'block-math', content: token.slice(2, -2).trim() });
    } else if (token.startsWith('$') && token.endsWith('$')) {
      segments.push({ kind: 'inline-math', content: token.slice(1, -1).trim() });
    } else if (token.startsWith('**') && token.endsWith('**')) {
      segments.push({ kind: 'bold', content: token.slice(2, -2) });
    }
    lastIndex = regex.lastIndex;
  }

  if (lastIndex < input.length) {
    segments.push({ kind: 'text', content: input.slice(lastIndex) });
  }
  return segments;
}

function renderLatex(tex: string, displayMode: boolean): string {
  try {
    return katex.renderToString(tex, {
      displayMode,
      throwOnError: false,
      strict: false,
      trust: false,
      macros: MEB_MACROS,
    });
  } catch {
    return tex;
  }
}

export const MathText: React.FC<MathTextProps> = ({ text, className = '' }) => {
  const tokens = tokenize(text);
  return (
    <span className={className}>
      {tokens.map((seg, idx) => {
        if (seg.kind === 'text') {
          return <React.Fragment key={idx}>{seg.content}</React.Fragment>;
        }
        if (seg.kind === 'bold') {
          return (
            <strong key={idx} className="font-semibold text-slate-900 dark:text-slate-50">
              {seg.content}
            </strong>
          );
        }
        const html = renderLatex(seg.content, seg.kind === 'block-math');
        if (seg.kind === 'block-math') {
          return (
            <span
              key={idx}
              className="block my-2 overflow-x-auto"
              dangerouslySetInnerHTML={{ __html: html }}
            />
          );
        }
        return (
          <span
            key={idx}
            className="inline-block align-baseline"
            dangerouslySetInnerHTML={{ __html: html }}
          />
        );
      })}
    </span>
  );
};
