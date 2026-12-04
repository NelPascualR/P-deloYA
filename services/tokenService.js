
const crypto = require('crypto');

// Generar un token aleatorio seguro
const generateToken = () => {
    return crypto.randomBytes(32).toString('hex');
};

// Convertir el token en un hash SHA-256
const hashToken = (token) => {
    return crypto
        .createHash('sha256')
        .update(token)
        .digest('hex');
};

// Calcular la fecha de vencimiento
const getExpirationDate = (minutes = 15) => {
    return new Date(Date.now() + minutes * 60 * 1000);
};

module.exports = {
    generateToken,
    hashToken,
    getExpirationDate
};
