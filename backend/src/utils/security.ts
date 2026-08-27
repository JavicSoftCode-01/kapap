// Patrones regex para detectar vectores de Inyección SQL y comandos destructivos
export const SQL_INJECTION_PATTERNS = [
  /(\%27)|(\')|(\-\-)|(\%23)|(#)/i,
  /((\%3D)|(=))[^\n]*((\%27)|(\')|(\-\-)|(\%3B)|(;))/i,
  /\w*((\%27)|(\'))(\s)*((\%6F)|o|(\%4F))((\%72)|r|(\%52))/i,
  /((\%27)|(\'))?(\s)*(union|select|insert|update|delete|drop|truncate|alter|create|exec|execute|cast|declare)\s+/i,
  /union(\s)+select/i,
  /or(\s)+(\d+)(\s)*=(\s)*(\d+)/i,
  /or(\s)+['"]\w*['"](\s)*=(\s)*['"]\w*['"]/i,
  /\/\*.*?\*\//i,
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
