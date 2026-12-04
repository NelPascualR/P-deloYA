
const express = require('express');
const router = express.Router();

const orderController = require('../../controllers/orderController');
const { authenticate, authorize } = require('../../middlewares/auth');

const { USER_ROLES } = require('../../utils/constants');

// Todas las rutas requieren autenticación
router.use(authenticate);

// Crear pedido (solo clientes)
router.post(
    '/',
    authorize(USER_ROLES.CLIENT),
    orderController.createOrder
);

// Consultar mis pedidos
router.get(
    '/my',
    authorize(
        USER_ROLES.CLIENT,
        USER_ROLES.DELIVERY,
        USER_ROLES.COMMERCE
    ),
    orderController.getMyOrders
);

// Cancelar un pedido propio (solo clientes)
router.put(
    '/:id/cancel',
    authorize(USER_ROLES.CLIENT),
    orderController.cancelMyOrder
);

// Ocultar un pedido del historial del cliente
router.put(
    '/:id/hide',
    authorize(USER_ROLES.CLIENT),
    orderController.hideMyOrder
);

// Consultar un pedido específico
router.get(
    '/:id',
    authorize(
        USER_ROLES.CLIENT,
        USER_ROLES.DELIVERY,
        USER_ROLES.COMMERCE,
        USER_ROLES.ADMIN
    ),
    orderController.getOrderById
);

module.exports = router;
