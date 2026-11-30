/**
 * Normaliza un celular al formato que usa Telegram (código de país, sin + ni espacios).
 * Pensado para Argentina: acepta "0223 15 581-8632", "223 5818632", "+54 9 223…", "54 223…".
 * Números de otros países se dejan con sus dígitos tal cual (tienen que incluir el código de país).
 */
export function normalizePhone(input: string): string {
  let d = input.replace(/\D/g, '');
  if (!d) return '';
  if (d.startsWith('00')) d = d.slice(2); // 0054…
  if (d.startsWith('54')) {
    d = d.slice(2);
    if (d.startsWith('9')) d = d.slice(1);
  } else if (d.length > 11 && !d.startsWith('0')) {
    return d; // otro país, ya con código
  }
  if (d.startsWith('0')) d = d.slice(1);
  // Sacar el "15" que va después del código de área (2, 3 o 4 dígitos)
  if (d.length === 12) {
    for (const area of [2, 3, 4]) {
      if (d.slice(area, area + 2) === '15') {
        d = d.slice(0, area) + d.slice(area + 2);
        break;
      }
    }
  }
  return d.length === 10 ? `549${d}` : input.replace(/\D/g, '');
}

export function formatPhone(d: string) {
  return d.startsWith('549') && d.length === 13 ? `+54 9 ${d.slice(3, 6)} ${d.slice(6, 9)}-${d.slice(9)}` : `+${d}`;
}
