
const express = require('express');
const router = express.Router();

const adminController = require('../../controllers/adminController');

const { authenticate, authorize } = require('../../middlewares/auth');

const { USER_ROLES } = require('../../utils/constants');

// Todas las rutas requieren autenticación
router.use(authenticate);

// Solo los administradores pueden acceder
router.use(authorize(USER_ROLES.ADMIN));

// Estadísticas generales
router.get(
    '/dashboard',
    adminController.getDashboard
);

// Consultar usuarios
router.get(
    '/users',
    adminController.getUsers
);

// Cambiar estado de usuarios
router.put(
    '/users/:id/status',
    adminController.updateUserStatus
);

// Consultar repartidores
router.get(
    '/deliveries',
    adminController.getDeliveries
);

// Editar información de un repartidor
router.put(
    '/deliveries/:id',
    adminController.updateDelivery
);

// Cambiar disponibilidad de repartidores
router.put(
    '/deliveries/:id/availability',
    adminController.updateDeliveryAvailability
);

// Eliminar repartidor
router.delete(
    '/deliveries/:id',
    adminController.deleteDelivery
);

// Comercios pendientes de aprobación
router.get(
    '/commerces/pending',
    adminController.getPendingCommerces
);

// Consultar comercios activos o inactivos
router.get(
    '/commerces',
    adminController.getCommerces
);

// Editar información de un comercio
router.put(
    '/commerces/:id',
    adminController.updateCommerce
);

// Aprobar, desactivar o reactivar comercio
router.put(
    '/commerces/:id/status',
    adminController.updateCommerceStatus
);

// Eliminar comercio si no tiene pedidos registrados
router.delete(
    '/commerces/:id',
    adminController.deleteCommerce
);

module.exports = router;
