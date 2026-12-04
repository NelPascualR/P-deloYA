
const express = require('express');
const router = express.Router();

const categoryController = require('../../controllers/categoryController');

const { authenticate, authorize } = require('../../middlewares/auth');
const validate = require('../../middlewares/validate');

const {
    createCategoryValidator,
    updateCategoryValidator
} = require('../../validators/categoryValidator');

const { USER_ROLES } = require('../../utils/constants');

// Consultar categorías de un comercio (público)
router.get(
    '/commerce/:commerceId',
    categoryController.getCategories
);

// Proteger las siguientes rutas
router.use(authenticate);
router.use(authorize(USER_ROLES.COMMERCE));

// Crear categoría en un comercio propio
router.post(
    '/commerce/:commerceId',
    createCategoryValidator,
    validate,
    categoryController.createCategory
);

// Actualizar categoría
router.put(
    '/:id',
    updateCategoryValidator,
    validate,
    categoryController.updateCategory
);

// Desactivar categoría
router.delete(
    '/:id',
    categoryController.deleteCategory
);

module.exports = router;
