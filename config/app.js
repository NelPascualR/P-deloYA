
const appConfig = {
    name: process.env.APP_NAME || 'PideloYA',
    url: process.env.APP_URL || 'http://localhost:3000',
    environment: process.env.NODE_ENV || 'development',
    port: Number(process.env.PORT) || 3000
};

module.exports = appConfig;
