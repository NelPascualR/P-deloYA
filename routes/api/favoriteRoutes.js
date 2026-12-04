
const express = require('express');
const router = express.Router();

const favoriteController = require('../../controllers/favoriteController');
const { authenticate } = require('../../middlewares/auth');

// Todas las rutas requieren iniciar sesión
router.use(authenticate);

// Consultar mis comercios favoritos
router.get(
    '/',
    favoriteController.getFavorites
);

// Agregar un comercio a favoritos
router.post(
    '/',
    favoriteController.addFavorite
);

// Eliminar un comercio de favoritos
router.delete(
    '/:commerceId',
    favoriteController.removeFavorite
);

module.exports = router;
