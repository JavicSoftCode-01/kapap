"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.validateCedulaEcuador = exports.validateNombreCompleto = void 0;
const validateNombreCompleto = (nombre) => {
    if (!nombre)
        return false;
    const trimmed = nombre.trim();
    // Mínimo 3 caracteres, máximo 40 caracteres
    if (trimmed.length < 3 || trimmed.length > 40)
        return false;
    // Solo letras (incluyendo acentos y ñ) y espacios.
    // Permite de 1 a 4 palabras (0 a 3 espacios intermedios).
    const regex = /^[a-zA-ZáéíóúÁÉÍÓÚñÑ]+(?: [a-zA-ZáéíóúÁÉÍÓÚñÑ]+){0,3}$/;
    return regex.test(trimmed);
};
exports.validateNombreCompleto = validateNombreCompleto;
const validateCedulaEcuador = (cedula) => {
    if (!cedula)
        return false;
    const trimmed = cedula.trim();
    if (trimmed.length !== 10)
        return false;
    if (!/^\d{10}$/.test(trimmed))
        return false;
    const provincia = parseInt(trimmed.substring(0, 2), 10);
    if (provincia < 1 || provincia > 24)
        return false;
    const tercerDigito = parseInt(trimmed.charAt(2), 10);
    if (tercerDigito >= 6)
        return false;
    const coeficientes = [2, 1, 2, 1, 2, 1, 2, 1, 2];
    let suma = 0;
    for (let i = 0; i < 9; i++) {
        let valor = parseInt(trimmed.charAt(i), 10) * coeficientes[i];
        if (valor >= 10)
            valor -= 9;
        suma += valor;
    }
    const digitoVerificador = parseInt(trimmed.charAt(9), 10);
    const residuo = suma % 10;
    const resultado = residuo === 0 ? 0 : 10 - residuo;
    return resultado === digitoVerificador;
};
exports.validateCedulaEcuador = validateCedulaEcuador;
