
const { body } = require('express-validator');

// Validaciones para crear un producto
const createProductValidator = [
    body('name')
        .trim()
        .notEmpty()
        .withMessage('El nombre del producto es obligatorio')
        .isLength({ min: 2, max: 120 })
        .withMessage('El nombre debe tener entre 2 y 120 caracteres'),

    body('description')
        .optional({ values: 'falsy' })
        .trim()
        .isLength({ max: 500 })
        .withMessage('La descripción no puede superar los 500 caracteres'),

    body('price')
        .notEmpty()
        .withMessage('El precio es obligatorio')
        .isFloat({ min: 0 })
        .withMessage('El precio debe ser un número igual o mayor que cero')
        .toFloat(),

    body('stock')
        .optional()
        .isInt({ min: 0 })
        .withMessage('Las existencias deben ser un número entero igual o mayor que cero')
        .toInt(),

    body('category')
        .notEmpty()
        .withMessage('Debes seleccionar una categoría')
        .isMongoId()
        .withMessage('La categoría seleccionada no es válida')
];

// Validaciones para actualizar un producto
const updateProductValidator = [
    body('name')
        .optional()
        .trim()
        .notEmpty()
        .withMessage('El nombre no puede estar vacío')
        .isLength({ min: 2, max: 120 })
        .withMessage('El nombre debe tener entre 2 y 120 caracteres'),

    body('description')
        .optional()
        .trim()
        .isLength({ max: 500 })
        .withMessage('La descripción no puede superar los 500 caracteres'),

    body('price')
        .optional()
        .isFloat({ min: 0 })
        .withMessage('El precio debe ser un número igual o mayor que cero')
        .toFloat(),

    body('stock')
        .optional()
        .isInt({ min: 0 })
        .withMessage('Las existencias deben ser un número entero igual o mayor que cero')
        .toInt(),

    body('category')
        .optional()
        .isMongoId()
        .withMessage('La categoría seleccionada no es válida'),

    body('isAvailable')
        .optional()
        .isBoolean()
        .withMessage('La disponibilidad debe ser verdadera o falsa')
];

module.exports = {
    createProductValidator,
    updateProductValidator
};
