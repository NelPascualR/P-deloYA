
const express = require('express');
const router = express.Router();

const userController = require('../../controllers/userController');

const { authenticate } = require('../../middlewares/auth');
const upload = require('../../middlewares/upload');

// Todas las rutas requieren iniciar sesión
router.use(authenticate);

// Consultar perfil
router.get(
    '/profile',
    userController.getProfile
);

// Actualizar información del perfil
router.put(
    '/profile',
    userController.updateProfile
);

// Actualizar imagen del perfil
router.put(
    '/profile/image',
    upload.single('image'),
    userController.updateProfileImage
);

module.exports = router;
