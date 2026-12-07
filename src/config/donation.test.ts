import { describe, expect, it } from 'vitest';
import {
  buildPixPayload,
  crc16Ccitt,
  DONATION_CONFIG,
} from './donation';

describe('Payload Pix Estático (BR Code EMV)', () => {
  it('calcula corretamente o CRC16-CCITT padrão (0x1021, init 0xFFFF)', () => {
    // Vetor de teste padrão CCITT-FALSE ("123456789" -> 0x29B1)
    expect(crc16Ccitt('123456789')).toBe('29B1');
  });

  it('monta o payload Pix estático completo com campos EMV e CRC válido', () => {
    const payload = buildPixPayload();

    expect(payload.startsWith('000201010211')).toBe(true);
    expect(payload).toContain(`0014br.gov.bcb.pix0136${DONATION_CONFIG.pixKey}`);
    expect(payload).toContain('52040000');
    expect(payload).toContain('5303986');
    expect(payload).toContain('5802BR');
    expect(payload).toContain('5924MATHEUS ANTONIO DA SILVA');
    expect(payload).toContain('6014RIO DE JANEIRO');
    expect(payload).toContain('62070503***');
    expect(payload).toMatch(/6304[0-9A-F]{4}$/);

    // Verifica que o CRC no final corresponde ao cálculo até "6304"
    const bodyWithTag = payload.slice(0, -4);
    const embeddedCrc = payload.slice(-4);
    expect(crc16Ccitt(bodyWithTag)).toBe(embeddedCrc);
  });
});
