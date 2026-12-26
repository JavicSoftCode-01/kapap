import { format, isValid, parseISO } from 'date-fns';
import { es } from 'date-fns/locale';

export const formatCurrency = (amount: number | string | null | undefined): string => {
  if (amount === null || amount === undefined || isNaN(Number(amount))) return '$0.00';
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Number(amount));
};

export const formatDate = (date: string | Date | null | undefined): string => {
  if (!date) return '-';
  try {
    const d = typeof date === 'string' ? parseISO(date.split('T')[0]) : date;
    if (!isValid(d)) return '-';
    // es-EC standard format: dd MMM yyyy (e.g. 15 may. 2026)
    return format(d, 'dd MMM yyyy', { locale: es });
  } catch {
    return '-';
  }
};

export const formatDateTime = (date: string | Date | null | undefined): string => {
  if (!date) return '---';
  try {
    const d = typeof date === 'string' ? new Date(date) : date;
    if (!isValid(d)) return '---';
    return format(d, 'dd/MM/yyyy - hh:mm a', { locale: es });
  } catch {
    return '---';
  }
};

export const formatPhone = (phone: string | null | undefined): string => {
  if (!phone) return '-';
  const clean = phone.trim();
  const digits = clean.replace(/\D/g, '');

  if (digits.startsWith('593')) {
    const rest = digits.substring(3);
    if (rest.length === 9) {
      return `+593 ${rest.slice(0, 2)} ${rest.slice(2, 5)} ${rest.slice(5)}`;
    }
    if (rest.length === 8) {
      return `+593 9${rest.slice(0, 1)} ${rest.slice(1, 4)} ${rest.slice(4)}`;
    }
  }

  if (digits.length === 10 && digits.startsWith('0')) {
    const rest = digits.substring(1);
    return `+593 ${rest.slice(0, 2)} ${rest.slice(2, 5)} ${rest.slice(5)}`;
  }

  if (digits.length === 9) {
    return `+593 ${digits.slice(0, 2)} ${digits.slice(2, 5)} ${digits.slice(5)}`;
  }

  if (digits.length === 8) {
    return `+593 9${digits.slice(0, 1)} ${digits.slice(1, 4)} ${digits.slice(4)}`;
  }

  return phone;
};

export const formatPhoneObfuscated = (phone: string | null | undefined): string => {
  if (!phone) return '---';
  const cleanPhone = phone.replace(/\s+/g, '');
  if (cleanPhone.startsWith('+593') && cleanPhone.length >= 13) {
    const p1 = cleanPhone.substring(0, 4);
    const p2 = cleanPhone.substring(4, 6);
    const p3 = cleanPhone.substring(cleanPhone.length - 4);
    return `${p1} ${p2} *** ${p3}`;
  }
  return phone;
};

export const formatPhoneInput = (val: string): string => {
  let digits = val.replace(/\D/g, '');
  if (digits.startsWith('593')) digits = digits.substring(3);
  if (digits.startsWith('0')) digits = digits.substring(1);
  if (digits.length > 9) digits = digits.substring(0, 9);
  
  if (digits.length <= 2) return digits;
  if (digits.length <= 5) return `${digits.slice(0, 2)} ${digits.slice(2)}`;
  return `${digits.slice(0, 2)} ${digits.slice(2, 5)} ${digits.slice(5)}`;
};

export const formatNombreInput = (val: string): string => {
  let normalized = val
    .replace(/à/g, 'á')
    .replace(/è/g, 'é')
    .replace(/ì/g, 'í')
    .replace(/ò/g, 'ó')
    .replace(/ù/g, 'ú')
    .replace(/À/g, 'Á')
    .replace(/È/g, 'É')
    .replace(/Ì/g, 'Í')
    .replace(/Ò/g, 'Ó')
    .replace(/Ù/g, 'Ú');

  normalized = normalized
    .replace(/[´`]\s*([aeiouAEIOU])/g, (_, v) => {
      const map: Record<string, string> = { a: 'á', e: 'é', i: 'í', o: 'ó', u: 'ú', A: 'Á', E: 'É', I: 'Í', O: 'Ó', U: 'Ú' };
      return map[v] || v;
    })
    .replace(/([aeiouAEIOU])\s*[´`]/g, (_, v) => {
      const map: Record<string, string> = { a: 'á', e: 'é', i: 'í', o: 'ó', u: 'ú', A: 'Á', E: 'É', I: 'Í', O: 'Ó', U: 'Ú' };
      return map[v] || v;
    });

  let formatted = normalized
    .replace(/[^a-zA-ZáéíóúÁÉÍÓÚüÜñÑ\s´`\u0300-\u036f]/g, '')
    .normalize('NFC')
    .replace(/[´`\u0300-\u036f]/g, '')
    .replace(/^\s+/, '')
    .replace(/\s{2,}/g, ' ');

  if (formatted.length > 40) {
    formatted = formatted.substring(0, 40);
  }
  return formatted;
};

export const formatCedulaInput = (val: string): string => {
  let formatted = val.replace(/\D/g, '');
  if (formatted.length > 10) {
    formatted = formatted.substring(0, 10);
  }
  return formatted;
};

export const formatRucCedulaInput = (val: string): string => {
  let formatted = val.replace(/\D/g, '');
  if (formatted.length > 13) {
    formatted = formatted.substring(0, 13);
  }
  return formatted;
};

export const formatUsernameInput = (val: string, maxLength = 20): string => {
  return val.replace(/[^a-zA-Z0-9._]/g, '').slice(0, maxLength);
};

export const formatRazonSocialInput = (val: string, maxLength = 80): string => {
  let normalized = val
    .replace(/à/g, 'á')
    .replace(/è/g, 'é')
    .replace(/ì/g, 'í')
    .replace(/ò/g, 'ó')
    .replace(/ù/g, 'ú')
    .replace(/À/g, 'Á')
    .replace(/È/g, 'É')
    .replace(/Ì/g, 'Í')
    .replace(/Ò/g, 'Ó')
    .replace(/Ù/g, 'Ú');

  let formatted = normalized
    .replace(/[^a-zA-Z0-9áéíóúÁÉÍÓÚüÜñÑ\s.,;\-_+\/"'&]/g, '')
    .replace(/^\s+/, '')
    .replace(/\s{2,}/g, ' ');

  if (formatted.length > maxLength) {
    formatted = formatted.substring(0, maxLength);
  }
  return formatted;
};

export const formatEmailInput = (val: string, maxLength = 100): string => {
  return val.replace(/\s+/g, '').slice(0, maxLength);
};

export const formatDescripcionInput = (val: string, maxLength = 150): string => {
  return val.replace(/[\x00-\x08\x0B\x0C\x0E-\x1F]/g, '').slice(0, maxLength);
};

export const formatProductoNombreInput = (val: string): string => {
  // Restricción estricta a máximo 40 caracteres
  return formatRazonSocialInput(val, 40);
};

export const formatCodigoBarrasSkuInput = (val: string): string => {
  // Solo letras mayúsculas, dígitos y símbolos - o _ (hasta 30 caracteres)
  return val.toUpperCase().replace(/[^A-Z0-9\-_]/g, '').slice(0, 30);
};

export const formatLoteInput = (val: string): string => {
  // Solo letras mayúsculas, dígitos y símbolos - o _ (hasta 30 caracteres)
  return val.toUpperCase().replace(/[^A-Z0-9\-_]/g, '').slice(0, 30);
};

/**
 * Retorna la fecha actual o especificada en formato 'YYYY-MM-DD' calibrada a la zona horaria de Ecuador (America/Guayaquil, UTC-5).
 * Neutraliza el desfase de medianoche causado por .toISOString() (UTC) después de las 19:00 hora local ecuatoriana.
 */
export const getTodayEcuadorString = (d: Date = new Date()): string => {
  try {
    return new Intl.DateTimeFormat('en-CA', {
      timeZone: 'America/Guayaquil',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(d);
  } catch {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }
};
