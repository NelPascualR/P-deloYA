
require('dotenv').config();

const express = require('express');
const path = require('path');
const fs = require('fs');

const connectDB = require('./config/database');
const apiRoutes = require('./routes/api');

const { swaggerUi, swaggerDocument } = require('./config/swagger');

const {
    notFound,
    errorHandler
} = require('./middlewares/errorHandler');

const app = express();

const PORT = Number(process.env.API_PORT || process.env.PORT) || 4000;

const uploadDirectory = path.resolve(
    process.env.UPLOAD_DIR || path.join(__dirname, 'public', 'uploads')
);

const legacyUploadDirectory = path.join(
    __dirname,
    'public',
    'uploads'
);

// Crear el directorio de almacenamiento si todavía no existe.
fs.mkdirSync(uploadDirectory, { recursive: true });

// Configurar la dirección pública de Swagger.
swaggerDocument.servers = [{
    url: process.env.API_PUBLIC_URL || `http://localhost:${PORT}`,
    description: 'Servidor de PídeloYA API'
}];

// Middlewares generales.
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Servir imágenes nuevas.
app.use('/uploads', express.static(uploadDirectory));

// Mantener disponibles las imágenes anteriores del proyecto.
if (uploadDirectory !== legacyUploadDirectory) {
    app.use('/uploads', express.static(legacyUploadDirectory));
}

// Comprobar el estado del servidor.
app.get('/health', (req, res) => {
    res.json({
        success: true,
        status: 'OK',
        application: 'PídeloYA API',
        message: 'API funcionando correctamente'
    });
});

// Documentación Swagger.
app.use(
    '/api-docs',
    swaggerUi.serve,
    swaggerUi.setup(swaggerDocument)
);

// Todas las rutas de la API.
app.use('/api', apiRoutes);

// Manejo de rutas y errores.
app.use(notFound);
app.use(errorHandler);

// Conectar MongoDB e iniciar el servidor.
const startServer = async () => {
    try {
        await connectDB();

        app.listen(PORT, '0.0.0.0', () => {
            console.log('====================================');
            console.log(' PídeloYA API iniciada correctamente');
            console.log(` Puerto: ${PORT}`);
            console.log(` Imágenes: ${uploadDirectory}`);
            console.log(` Swagger: http://localhost:${PORT}/api-docs`);
            console.log('====================================');
        });

    } catch (error) {
        console.error('No se pudo iniciar la API:', error.message);
        process.exit(1);
    }
};

startServer();
