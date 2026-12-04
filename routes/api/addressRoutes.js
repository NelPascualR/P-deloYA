
const express = require('express');
const router = express.Router();

const addressController = require('../../controllers/addressController');
const { authenticate } = require('../../middlewares/auth');

// Todas las rutas requieren autenticación
router.use(authenticate);

// Consultar mis direcciones
router.get(
    '/',
    addressController.getAddresses
);

// Registrar una dirección
router.post(
    '/',
    addressController.createAddress
);

// Actualizar una dirección
router.put(
    '/:id',
    addressController.updateAddress
);

// Eliminar una dirección
router.delete(
    '/:id',
    addressController.deleteAddress
);

module.exports = router;
