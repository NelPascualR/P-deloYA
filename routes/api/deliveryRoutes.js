
const express = require('express');
const router = express.Router();

const deliveryController = require('../../controllers/deliveryController');

const { authenticate, authorize } = require('../../middlewares/auth');

const { USER_ROLES } = require('../../utils/constants');

// Todas las rutas requieren autenticación
router.use(authenticate);

// Solo los repartidores pueden acceder
router.use(authorize(USER_ROLES.DELIVERY));

// Consultar perfil de repartidor
router.get(
    '/profile',
    deliveryController.getDeliveryProfile
);

// Cambiar disponibilidad
router.put(
    '/availability',
    deliveryController.updateAvailability
);

// Consultar pedidos asignados
router.get(
    '/orders',
    deliveryController.getMyDeliveryOrders
);

// Actualizar estado de un pedido asignado
router.put(
    '/orders/:id/status',
    deliveryController.updateDeliveryOrderStatus
);

module.exports = router;
