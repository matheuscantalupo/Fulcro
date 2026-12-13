import React from 'react';

export type MathToken =
  | { kind: 'text'; value: string }
  | { kind: 'sub'; value: string }
  | { kind: 'sup'; value: string };

const TOKEN_RE = /_\{([^}]+)\}|\^\{([^}]+)\}/g;

export function parseMathTokens(input: string): MathToken[] {
  if (!input || (!input.includes('_{') && !input.includes('^{'))) {
    return input ? [{ kind: 'text', value: input }] : [];
  }

  const tokens: MathToken[] = [];
  let lastIndex = 0;

  for (const match of input.matchAll(TOKEN_RE)) {
    const idx = match.index ?? 0;
    if (idx > lastIndex) {
      tokens.push({ kind: 'text', value: input.slice(lastIndex, idx) });
    }
    if (match[1] !== undefined) {
      tokens.push({ kind: 'sub', value: match[1] });
    } else if (match[2] !== undefined) {
      tokens.push({ kind: 'sup', value: match[2] });
    }
    lastIndex = idx + match[0].length;
  }

  if (lastIndex < input.length) {
    tokens.push({ kind: 'text', value: input.slice(lastIndex) });
  }

  return tokens;
}

export function stripMathMarkup(input: string): string {
  if (!input) return input;
  return input.replace(TOKEN_RE, (_full, sub?: string, sup?: string) =>
    sub !== undefined ? sub : sup !== undefined ? sup : ''
  );
}

export function MathText({ text }: { text: string }) {
  const tokens = parseMathTokens(text);
  if (tokens.length === 0) return null;
  if (tokens.length === 1 && tokens[0].kind === 'text') {
    return <>{tokens[0].value}</>;
  }

  return (
    <span>
      {tokens.map((token, idx) => {
        if (token.kind === 'sub') {
          return (
            <sub
              key={idx}
              className="text-[0.74em] leading-none font-medium tracking-normal [vertical-align:-0.2em]"
            >
              {token.value}
            </sub>
          );
        }
        if (token.kind === 'sup') {
          return (
            <sup
              key={idx}
              className="text-[0.74em] leading-none font-medium tracking-normal [vertical-align:0.35em]"
            >
              {token.value}
            </sup>
          );
        }
        return <React.Fragment key={idx}>{token.value}</React.Fragment>;
      })}
    </span>
  );
}

const SVG_OFFSETS: Record<MathToken['kind'], { offset: number; scale: number }> = {
  text: { offset: 0, scale: 1 },
  sub: { offset: 0.2, scale: 0.72 },
  sup: { offset: -0.3, scale: 0.72 },
};

export function SvgMathText({ text }: { text: string }) {
  const tokens = parseMathTokens(text);
  if (tokens.length === 0) return null;
  if (tokens.length === 1 && tokens[0].kind === 'text') {
    return <>{tokens[0].value}</>;
  }

  let currentOffset = 0;

  return (
    <>
      {tokens.map((token, idx) => {
        const spec = SVG_OFFSETS[token.kind];
        const dyInChildEm = (spec.offset - currentOffset) / spec.scale;
        currentOffset = spec.offset;
        const dyAttr =
          Math.abs(dyInChildEm) > 0.001
            ? `${dyInChildEm.toFixed(3)}em`
            : undefined;

        if (token.kind === 'text') {
          return (
            <tspan key={idx} dy={dyAttr}>
              {token.value}
            </tspan>
          );
        }

        return (
          <tspan
            key={idx}
            dy={dyAttr}
            fontSize="0.72em"
            fontWeight={500}
          >
            {token.value}
          </tspan>
        );
      })}
    </>
  );
}
