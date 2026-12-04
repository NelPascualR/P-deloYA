
const jwtConfig = {
    secret: process.env.JWT_SECRET,
    expiresIn: process.env.JWT_EXPIRES_IN || '1d'
};

if (!jwtConfig.secret) {
    throw new Error('Falta configurar JWT_SECRET en el archivo .env');
}

module.exports = jwtConfig;
