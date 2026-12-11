import { describe, expect, it } from 'vitest';
import { parseMathTokens, stripMathMarkup } from './MathText';

describe('MathText parser', () => {
  it('parses subscripts and superscripts cleanly', () => {
    expect(parseMathTokens('Força máxima (F_{máx})')).toEqual([
      { kind: 'text', value: 'Força máxima (F' },
      { kind: 'sub', value: 'máx' },
      { kind: 'text', value: ')' },
    ]);

    expect(parseMathTokens('D_{o,lim} = 120 mm^{2}')).toEqual([
      { kind: 'text', value: 'D' },
      { kind: 'sub', value: 'o,lim' },
      { kind: 'text', value: ' = 120 mm' },
      { kind: 'sup', value: '2' },
    ]);
  });

  it('returns plain text untouched when no markup exists', () => {
    expect(parseMathTokens('Torque necessário (T)')).toEqual([
      { kind: 'text', value: 'Torque necessário (T)' },
    ]);
  });

  it('strips math markup for accessible labels', () => {
    expect(stripMathMarkup('Força máxima (F_{máx})')).toBe(
      'Força máxima (Fmáx)'
    );
    expect(stripMathMarkup('Pressão (p_{máx,2}) em mm^{2}')).toBe(
      'Pressão (pmáx,2) em mm2'
    );
  });
});
