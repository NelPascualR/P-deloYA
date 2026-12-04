
const express = require('express');
const router = express.Router();

const configurationController = require('../../controllers/configurationController');

const { authenticate, authorize } = require('../../middlewares/auth');

const { USER_ROLES } = require('../../utils/constants');

// Todas las operaciones requieren autenticación
router.use(authenticate);

// Solo administradores pueden gestionar configuraciones
router.use(authorize(USER_ROLES.ADMIN));

// Consultar configuraciones
router.get(
    '/',
    configurationController.getConfigurations
);

// Guardar o actualizar configuración
router.put(
    '/',
    configurationController.saveConfiguration
);

// Eliminar configuración
router.delete(
    '/:id',
    configurationController.deleteConfiguration
);

// Consultar tipos de comercios
router.get(
    '/commerce-types',
    configurationController.getCommerceTypes
);

// Crear tipo de comercio
router.post(
    '/commerce-types',
    configurationController.createCommerceType
);

// Actualizar tipo de comercio
router.put(
    '/commerce-types/:id',
    configurationController.updateCommerceType
);

// Eliminar tipo de comercio
router.delete(
    '/commerce-types/:id',
    configurationController.deleteCommerceType
);

module.exports = router;
    