
const express = require('express');
const router = express.Router();

const productController = require('../../controllers/productController');

const { authenticate, authorize } = require('../../middlewares/auth');
const upload = require('../../middlewares/upload');
const validate = require('../../middlewares/validate');

const {
    createProductValidator,
    updateProductValidator
} = require('../../validators/productValidator');

const { USER_ROLES } = require('../../utils/constants');

// Consultar productos disponibles de un comercio (público)
router.get(
    '/commerce/:commerceId',
    productController.getProducts
);

// Proteger las siguientes rutas
router.use(authenticate);
router.use(authorize(USER_ROLES.COMMERCE));

// Consultar todo el inventario del comercio propietario
router.get(
    '/manage/commerce/:commerceId',
    productController.getMyProducts
);

// Crear producto en un comercio propio
router.post(
    '/commerce/:commerceId',
    upload.single('image'),
    createProductValidator,
    validate,
    productController.createProduct
);

// Actualizar producto
router.put(
    '/:id',
    upload.single('image'),
    updateProductValidator,
    validate,
    productController.updateProduct
);

// Desactivar producto
router.delete(
    '/:id',
    productController.deleteProduct
);

module.exports = router;
