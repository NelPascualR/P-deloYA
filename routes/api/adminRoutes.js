
const express = require('express');
const router = express.Router();

const adminController = require('../../controllers/adminController');

const { authenticate, authorize } = require('../../middlewares/auth');

const { USER_ROLES } = require('../../utils/constants');

// Todas las rutas requieren autenticación
router.use(authenticate);

// Solo los administradores pueden acceder
router.use(authorize(USER_ROLES.ADMIN));

// Consultar estadísticas del dashboard
router.get(
    '/dashboard',
    adminController.getDashboard
);

// Consultar usuarios
router.get(
    '/users',
    adminController.getUsers
);

// Activar, suspender o cambiar estado de usuarios
router.put(
    '/users/:id/status',
    adminController.updateUserStatus
);

// Consultar repartidores y sus perfiles
router.get(
    '/deliveries',
    adminController.getDeliveries
);

// Cambiar disponibilidad de un repartidor
router.put(
    '/deliveries/:id/availability',
    adminController.updateDeliveryAvailability
);

// Eliminar un repartidor
router.delete(
    '/deliveries/:id',
    adminController.deleteDelivery
);

// Consultar comercios pendientes de aprobación
router.get(
    '/commerces/pending',
    adminController.getPendingCommerces
);

// Aprobar, rechazar o cambiar estado de comercios
router.put(
    '/commerces/:id/status',
    adminController.updateCommerceStatus
);

module.exports = router;
