// Colores ANSI para la consola
export const c = {
  reset:   '\x1b[0m',
  bold:    '\x1b[1m',
  dim:     '\x1b[2m',
  red:     '\x1b[31m',
  bgRed:   '\x1b[41m',
  green:   '\x1b[32m',
  yellow:  '\x1b[33m',
  magenta: '\x1b[35m',
  cyan:    '\x1b[36m',
  white:   '\x1b[97m',
  gray:    '\x1b[90m',
  
  // Métodos HTTP
  GET:     '\x1b[36m',   // Cyan
  POST:    '\x1b[32m',   // Green
  PUT:     '\x1b[33m',   // Yellow
  PATCH:   '\x1b[35m',   // Magenta
  DELETE:  '\x1b[31m',   // Red
  
  // Status codes
  s2xx:    '\x1b[32m',   // Green  (2xx)
  s3xx:    '\x1b[36m',   // Cyan   (3xx)
  s4xx:    '\x1b[33m',   // Yellow (4xx)
  s5xx:    '\x1b[31m',   // Red    (5xx)
};
