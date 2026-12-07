export const DONATION_CONFIG = {
  title: 'APOIE O FULCRO',
  introPrimary:
    'O Fulcro é um projeto independente, desenvolvido para oferecer uma ferramenta gratuita e didática de projeto de elementos de máquinas para estudantes de Engenharia Mecânica.',
  introSecondary:
    'Sua contribuição voluntária ajuda a manter o desenvolvimento e financiar melhorias futuras.',
  receiverFull: 'MATHEUS ANTONIO DA SILVA CANTALUPO',
  receiverEmv: 'MATHEUS ANTONIO DA SILVA', // Máximo 25 caracteres conforme padrão BR Code EMV
  pixKey: 'dc81880d-4bc4-43b8-bf05-9c6ddcaaeea1',
  city: 'RIO DE JANEIRO',
  footer:
    'Muito obrigado pelo apoio! Toda contribuição voluntária fortalece a manutenção e a evolução contínua do Fulcro.',
} as const;

function tlv(id: string, value: string): string {
  const len = value.length.toString().padStart(2, '0');
  return `${id}${len}${value}`;
}

/**
 * CRC16-CCITT (polinômio 0x1021, valor inicial 0xFFFF)
 * Calculado sobre todo o payload incluindo "6304".
 */
export function crc16Ccitt(payload: string): string {
  let crc = 0xffff;
  const encoder = new TextEncoder();
  const bytes = encoder.encode(payload);

  for (const byte of bytes) {
    crc ^= byte << 8;
    for (let bit = 0; bit < 8; bit++) {
      if ((crc & 0x8000) !== 0) {
        crc = ((crc << 1) ^ 0x1021) & 0xffff;
      } else {
        crc = (crc << 1) & 0xffff;
      }
    }
  }

  return crc.toString(16).toUpperCase().padStart(4, '0');
}

export interface PixPayloadOptions {
  pixKey?: string;
  receiverName?: string;
  city?: string;
  txId?: string;
}

export function buildPixPayload(options: PixPayloadOptions = {}): string {
  const pixKey = options.pixKey ?? DONATION_CONFIG.pixKey;
  const rawName = (options.receiverName ?? DONATION_CONFIG.receiverEmv)
    .slice(0, 25)
    .trim();
  const city = (options.city ?? DONATION_CONFIG.city).slice(0, 15).trim();
  const txId = options.txId ?? '***';

  const merchantAccountInfo =
    tlv('00', 'br.gov.bcb.pix') + tlv('01', pixKey);
  const additionalData = tlv('05', txId);

  const payloadWithoutCrc =
    tlv('00', '01') +
    tlv('01', '11') +
    tlv('26', merchantAccountInfo) +
    tlv('52', '0000') +
    tlv('53', '986') +
    tlv('58', 'BR') +
    tlv('59', rawName) +
    tlv('60', city) +
    tlv('62', additionalData) +
    '6304';

  const crc = crc16Ccitt(payloadWithoutCrc);
  return payloadWithoutCrc + crc;
}
