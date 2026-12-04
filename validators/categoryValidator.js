
const { body } = require('express-validator');

// Validaciones para crear una categoría
const createCategoryValidator = [
    body('name')
        .trim()
        .notEmpty()
        .withMessage('El nombre de la categoría es obligatorio')
        .isLength({ min: 2, max: 80 })
        .withMessage('El nombre debe tener entre 2 y 80 caracteres'),

    body('description')
        .optional({ values: 'falsy' })
        .trim()
        .isLength({ max: 250 })
        .withMessage('La descripción no puede superar los 250 caracteres'),

    body('image')
        .optional({ values: 'falsy' })
        .isString()
        .withMessage('La imagen debe ser una dirección de texto')
];

// Validaciones para actualizar una categoría
const updateCategoryValidator = [
    body('name')
        .optional()
        .trim()
        .notEmpty()
        .withMessage('El nombre no puede estar vacío')
        .isLength({ min: 2, max: 80 })
        .withMessage('El nombre debe tener entre 2 y 80 caracteres'),

    body('description')
        .optional()
        .trim()
        .isLength({ max: 250 })
        .withMessage('La descripción no puede superar los 250 caracteres'),

    body('image')
        .optional()
        .isString()
        .withMessage('La imagen debe ser una dirección de texto')
];

module.exports = {
    createCategoryValidator,
    updateCategoryValidator
};
