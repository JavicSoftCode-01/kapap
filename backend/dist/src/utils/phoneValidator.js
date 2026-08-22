"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.normalizeAndValidatePhone = normalizeAndValidatePhone;
function normalizeAndValidatePhone(phone) {
    if (!phone || !phone.trim()) {
        return { phone: null };
    }
    let clean = phone.trim().replace(/[^\d+]/g, '');
    if (!clean)
        return { phone: null };
    if (clean.startsWith('+593')) {
        clean = clean.substring(4);
    }
    else if (clean.startsWith('593')) {
        clean = clean.substring(3);
    }
    else if (clean.startsWith('0')) {
        clean = clean.substring(1);
    }
    // Quitar cualquier caracter no numérico
    clean = clean.replace(/\D/g, '');
    if (clean.length !== 9) {
        return {
            phone: null,
            error: 'El número de teléfono debe contener exactamente 9 dígitos después del prefijo +593 (ej: 99 999 9999).'
        };
    }
    return {
        phone: `+593${clean}`
    };
}
