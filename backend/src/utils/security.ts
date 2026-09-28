// Patrones regex refinados para detectar vectores reales de Inyección SQL destructivos
// sin falsos positivos en caracteres comunes como '#' (colores, hashtags) o comillas simples en nombres propios.
export const SQL_INJECTION_PATTERNS = [
  /(\-\-)|(\/\*.*?\*\/)/i, // Comentarios SQL destructivos
  /union(\s)+select/i,
  /or(\s)+(\d+)(\s)*=(\s)*(\d+)/i,
  /or(\s)+['"]\w*['"](\s)*=(\s)*['"]\w*['"]/i,
  /(;\s*(drop|truncate|alter|delete|update)\s+table)/i,
  /benchmark\s*\(|sleep\s*\(/i,
  /xp_cmdshell|information_schema/i,
];

export const containsSqlInjection = (value: unknown): boolean => {
  if (typeof value === 'string') {
    return SQL_INJECTION_PATTERNS.some((pattern) => pattern.test(value));
  }
  if (typeof value === 'object' && value !== null) {
    return Object.values(value).some((v) => containsSqlInjection(v));
  }
  return false;
};
