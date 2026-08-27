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
  const d = typeof date === 'string' ? new Date(date) : date;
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
  const cleaned = phone.replace(/\D/g, '');
  if (cleaned.length === 10) {
    return `${cleaned.slice(0, 3)} ${cleaned.slice(3, 6)} ${cleaned.slice(6)}`;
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
  // Allow only letters (including accents/ñ) and spaces
  // Disallow leading spaces and consecutive spaces
  let formatted = val
    .replace(/[^a-zA-ZáéíóúÁÉÍÓÚñÑ\s]/g, '')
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
