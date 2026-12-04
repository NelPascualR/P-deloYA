
const express = require('express');
const router = express.Router();

const cartController = require('../../controllers/cartController');
const { authenticate, authorize } = require('../../middlewares/auth');

const { USER_ROLES } = require('../../utils/constants');

// Todas las rutas requieren autenticación
router.use(authenticate);

// Solo los clientes pueden administrar su carrito
router.use(authorize(USER_ROLES.CLIENT));

// Consultar carrito
router.get(
    '/',
    cartController.getCart
);

// Agregar producto al carrito
router.post(
    '/items',
    cartController.addToCart
);

// Actualizar cantidad de un producto
router.put(
    '/items/:productId',
    cartController.updateCartItem
);

// Eliminar producto del carrito
router.delete(
    '/items/:productId',
    cartController.removeCartItem
);

// Vaciar carrito
router.delete(
    '/',
    cartController.clearCart
);

module.exports = router;
