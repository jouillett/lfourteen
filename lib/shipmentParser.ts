const CARRIER_RULES: { name: string; keywords: string[] }[] = [
  { name: 'CJ대한통운', keywords: ['cj대한통운', '대한통운', 'cj택배', 'cj'] },
  { name: '롯데택배', keywords: ['롯데택배', '롯데', '현대택배'] },
  { name: '한진택배', keywords: ['한진택배', '한진'] },
  { name: '우체국택배', keywords: ['우체국택배', '우체국', 'epost'] },
  { name: '로젠택배', keywords: ['로젠택배', '로젠'] },
  { name: '경동택배', keywords: ['경동택배', '경동'] },
  { name: '대신택배', keywords: ['대신택배', '대신'] },
  { name: '일양로지스', keywords: ['일양로지스', '일양택배', '일양'] },
];

export function extractExcelCellText(val: unknown): string {
  if (val === null || val === undefined) return '';
  if (typeof val === 'object') {
    const obj = val as Record<string, any>;
    if (Array.isArray(obj.richText)) {
      return obj.richText.map((part: any) => part?.text ?? '').join('').trim();
    }
    if (obj.result !== undefined && obj.result !== null) {
      return String(obj.result).trim();
    }
    if (obj.text !== undefined && obj.text !== null) {
      return String(obj.text).trim();
    }
  }
  return String(val).trim();
}

/**
 * Parses a tracking cell from Excel into `<택배사>|<숫자송장번호>` format.
 * - Extracts only digits for the tracking number.
 * - If the value starts with a digit, defaults to `롯데택배`.
 * - Otherwise matches the leading text against known carriers and defaults to `롯데택배` if unmatched.
 */
export function parseShipmentCell(rawValue: unknown): string | null {
  const text = extractExcelCellText(rawValue);
  if (!text) return null;

  if (/^\d/.test(text)) {
    const digits = text.replace(/\D/g, '');
    return digits ? `롯데택배|${digits}` : null;
  }

  const match = text.match(/^([^\d]*)([\s\S]*)$/);
  const prefix = match?.[1] ?? '';
  const rest = match?.[2] ?? '';
  const digits = rest.replace(/\D/g, '');
  if (!digits) return null;

  const normalizedPrefix = prefix.toLowerCase().replace(/\s+/g, '');
  const matched = CARRIER_RULES.find((rule) =>
    rule.keywords.some((keyword) => normalizedPrefix.includes(keyword))
  );

  const carrierName = matched ? matched.name : '롯데택배';
  return `${carrierName}|${digits}`;
}
