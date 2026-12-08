
const express = require('express');
const router = express.Router();

const favoriteController = require('../../controllers/favoriteController');
const { authenticate, authorize } = require('../../middlewares/auth');

// Todas las rutas requieren autenticación y rol Client
router.use(authenticate);
router.use(authorize('Client'));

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
