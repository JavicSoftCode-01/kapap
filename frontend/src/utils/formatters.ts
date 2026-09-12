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
  let d: Date;
  if (typeof date === 'string') {
    const cleanStr = date.split('T')[0];
    const parts = cleanStr.split('-');
    if (parts.length === 3) {
      const year = parseInt(parts[0], 10);
      const month = parseInt(parts[1], 10) - 1;
      const day = parseInt(parts[2], 10);
      d = new Date(year, month, day, 12, 0, 0);
    } else {
      d = new Date(date);
    }
  } else {
    d = date;
  }
  if (isNaN(d.getTime())) return '-';
  return new Intl.DateTimeFormat('es-EC', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(d);
};

export const formatDateTime = (date: string | Date | null | undefined): string => {
  if (!date) return '---';
  const d = typeof date === 'string' ? new Date(date) : date;
  if (isNaN(d.getTime())) return '---';
  const datePart = d.toLocaleDateString('es-EC');
  const timePart = d.toLocaleTimeString('es-EC', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  });
  return `${datePart} - ${timePart}`;
};

export const formatPhone = (phone: string | null | undefined): string => {
  if (!phone) return '-';
  const clean = phone.trim();
  const digits = clean.replace(/\D/g, '');

  // Si tiene prefijo 593 (ej: 593990009001 o 59390009001)
  if (digits.startsWith('593')) {
    const rest = digits.substring(3);
    if (rest.length === 9) {
      // +593 99 999 9999
      return `+593 ${rest.slice(0, 2)} ${rest.slice(2, 5)} ${rest.slice(5)}`;
    }
    if (rest.length === 8) {
      return `+593 9${rest.slice(0, 1)} ${rest.slice(1, 4)} ${rest.slice(4)}`;
    }
  }

  // Formato local de 10 dígitos (ej: 0990009001) -> +593 99 000 9001
  if (digits.length === 10 && digits.startsWith('0')) {
    const rest = digits.substring(1);
    return `+593 ${rest.slice(0, 2)} ${rest.slice(2, 5)} ${rest.slice(5)}`;
  }

  // Si tiene 9 dígitos (sin el 0 inicial, ej: 990009001)
  if (digits.length === 9) {
    return `+593 ${digits.slice(0, 2)} ${digits.slice(2, 5)} ${digits.slice(5)}`;
  }

  // Si tiene 8 dígitos (ej: 90009001)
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
  if (digits.startsWith('0')) digits = digits.substring(1);
  if (digits.length > 9) digits = digits.substring(0, 9);
  
  if (digits.length <= 2) return digits;
  if (digits.length <= 5) return `${digits.slice(0, 2)} ${digits.slice(2)}`;
  return `${digits.slice(0, 2)} ${digits.slice(2, 5)} ${digits.slice(5)}`;
};

export const formatNombreInput = (val: string): string => {
  // Convertir tildes graves accidentales a agudas estándar (ej. dìa -> día)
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

  // Combinar teclas muertas o acentos independientes con vocales contiguas (ej. ´ + i -> í)
  normalized = normalized
    .replace(/[´`]\s*([aeiouAEIOU])/g, (_, v) => {
      const map: Record<string, string> = { a: 'á', e: 'é', i: 'í', o: 'ó', u: 'ú', A: 'Á', E: 'É', I: 'Í', O: 'Ó', U: 'Ú' };
      return map[v] || v;
    })
    .replace(/([aeiouAEIOU])\s*[´`]/g, (_, v) => {
      const map: Record<string, string> = { a: 'á', e: 'é', i: 'í', o: 'ó', u: 'ú', A: 'Á', E: 'É', I: 'Í', O: 'Ó', U: 'Ú' };
      return map[v] || v;
    });

  // Permitir letras, vocales con tildes, diéresis, ñ y espacios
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
  // Allow only digits
  let formatted = val.replace(/\D/g, '');
  if (formatted.length > 10) {
    formatted = formatted.substring(0, 10);
  }
  return formatted;
};

export const formatRucCedulaInput = (val: string): string => {
  // Allow only digits up to 13 for RUC
  let formatted = val.replace(/\D/g, '');
  if (formatted.length > 13) {
    formatted = formatted.substring(0, 13);
  }
  return formatted;
};

export const formatUsernameInput = (val: string, maxLength = 20): string => {
  // Solo permite letras, números, punto y guion bajo
  return val.replace(/[^a-zA-Z0-9._]/g, '').slice(0, maxLength);
};

export const formatRazonSocialInput = (val: string, maxLength = 80): string => {
  // Normalizar acentos graves a estándar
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

  // Permitir letras, números, espacios y los símbolos: . , ; - _ + / " ' &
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
  // Sin espacios, minúsculas, hasta maxLength
  return val.replace(/\s+/g, '').slice(0, maxLength);
};

export const formatDescripcionInput = (val: string, maxLength = 150): string => {
  // Elimina caracteres de control y recorta a maxLength
  return val.replace(/[\x00-\x08\x0B\x0C\x0E-\x1F]/g, '').slice(0, maxLength);
};
