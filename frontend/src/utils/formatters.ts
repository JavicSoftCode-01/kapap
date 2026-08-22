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
  if (!date) return '-';
  const d = typeof date === 'string' ? new Date(date) : date;
  if (isNaN(d.getTime())) return '-';
  return new Intl.DateTimeFormat('es-EC', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(d);
};

export const formatPhone = (phone: string | null | undefined): string => {
  if (!phone) return '-';
  const cleaned = phone.replace(/\D/g, '');
  if (cleaned.length === 10) {
    return `${cleaned.slice(0, 3)} ${cleaned.slice(3, 6)} ${cleaned.slice(6)}`;
  }
  return phone;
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
