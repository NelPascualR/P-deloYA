
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');

const uploadDirectory = path.resolve(
    process.env.UPLOAD_DIR || path.join(__dirname, '..', 'public', 'uploads')
);

// Crear la carpeta de almacenamiento si no existe.
if (!fs.existsSync(uploadDirectory)) {
    fs.mkdirSync(uploadDirectory, { recursive: true });
}

// Configurar almacenamiento.
const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, uploadDirectory);
    },

    filename: (req, file, cb) => {
        const extension = path.extname(file.originalname).toLowerCase();

        const uniqueName = `${Date.now()}-${crypto.randomBytes(8).toString('hex')}${extension}`;

        cb(null, uniqueName);
    }
});

// Permitir únicamente imágenes.
const fileFilter = (req, file, cb) => {
    const allowedTypes = [
        'image/jpeg',
        'image/png',
        'image/webp'
    ];

    if (allowedTypes.includes(file.mimetype)) {
        return cb(null, true);
    }

    cb(new Error('Formato no permitido. Utiliza JPG, PNG o WEBP.'));
};

// Configuración general de Multer.
const upload = multer({
    storage,
    fileFilter,
    limits: {
        fileSize: 5 * 1024 * 1024
    }
});

module.exports = upload;
