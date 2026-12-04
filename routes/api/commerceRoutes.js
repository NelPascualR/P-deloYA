
const express = require('express');
const router = express.Router();

const commerceController = require('../../controllers/commerceController');
const commerceOrderController = require('../../controllers/commerceOrderController');

const { authenticate, authorize } = require('../../middlewares/auth');
const { USER_ROLES } = require('../../utils/constants');

// Rutas públicas
router.get('/types', commerceController.getCommerceTypes);
router.get('/', commerceController.getCommerces);

// Rutas privadas del propietario del comercio
router.get(
    '/my',
    authenticate,
    authorize(USER_ROLES.COMMERCE),
    commerceController.getMyCommerces
);

router.get(
    '/my/orders',
    authenticate,
    authorize(USER_ROLES.COMMERCE),
    commerceOrderController.getMyCommerceOrders
);

router.put(
    '/my/orders/:id/assign-delivery',
    authenticate,
    authorize(USER_ROLES.COMMERCE),
    commerceOrderController.assignDelivery
);

// Cancelar un pedido propio del comercio 
router.put(
    '/my/orders/:id/cancel',
    authenticate,
    authorize(USER_ROLES.COMMERCE),
    commerceOrderController.cancelCommerceOrder
);

// Consultar un comercio específico
router.get('/:id', commerceController.getCommerceById);

// Crear y actualizar comercios
router.post(
    '/',
    authenticate,
    authorize(USER_ROLES.COMMERCE),
    commerceController.createCommerce
);

router.put(
    '/:id',
    authenticate,
    authorize(USER_ROLES.COMMERCE),
    commerceController.updateCommerce
);

// Abrir o cerrar un comercio propio
router.put(
    '/my/:id/availability',
    authenticate,
    authorize(USER_ROLES.COMMERCE),
    commerceController.updateCommerceAvailability
);

module.exports = router;
