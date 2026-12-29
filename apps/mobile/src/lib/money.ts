// Money is stored as whole centavos (integers). This turns it into text for the screen.

/** 3000 -> "₱30", 125050 -> "₱1,250.50", 0 -> "₱0". Never uses floats for the maths. */
export function formatPesos(centavos: number): string {
  if (!Number.isInteger(centavos)) {
    throw new Error('Money must be a whole number of centavos.');
  }
  const negative = centavos < 0;
  const abs = Math.abs(centavos);
  const pesos = Math.floor(abs / 100);
  const cents = abs % 100;
  const pesoText = String(pesos).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  const centText = cents === 0 ? '' : `.${String(cents).padStart(2, '0')}`;
  return `${negative ? '-' : ''}₱${pesoText}${centText}`;
}

/** "1,250.50" or "30" typed by a person -> 125050. Returns null if it is not a valid amount. */
export function parsePesos(text: string): number | null {
  const cleaned = text.replace(/[₱,\s]/g, '');
  if (!/^\d+(\.\d{1,2})?$/.test(cleaned)) return null;
  const [pesos, cents = ''] = cleaned.split('.');
  return Number(pesos) * 100 + Number(cents.padEnd(2, '0'));
}
