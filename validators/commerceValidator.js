
const { body } = require('express-validator');

// Validaciones para registrar un comercio
const createCommerceValidator = [
    body('name')
        .trim()
        .notEmpty()
        .withMessage('El nombre del comercio es obligatorio')
        .isLength({ min: 2, max: 100 })
        .withMessage('El nombre debe tener entre 2 y 100 caracteres'),

    body('description')
        .optional({ values: 'falsy' })
        .trim()
        .isLength({ max: 500 })
        .withMessage('La descripción no puede superar los 500 caracteres'),

    body('type')
        .notEmpty()
        .withMessage('Debes seleccionar un tipo de comercio')
        .isMongoId()
        .withMessage('El tipo de comercio no es válido'),

    body('phone')
        .trim()
        .notEmpty()
        .withMessage('El teléfono del comercio es obligatorio')
        .isLength({ min: 7, max: 20 })
        .withMessage('El teléfono debe tener entre 7 y 20 caracteres'),

    body('email')
        .optional({ values: 'falsy' })
        .trim()
        .isEmail()
        .withMessage('El correo del comercio no es válido')
        .normalizeEmail(),

    body('address')
        .isObject()
        .withMessage('Debes proporcionar una dirección válida'),

    body('address.street')
        .trim()
        .notEmpty()
        .withMessage('La calle del comercio es obligatoria'),

    body('address.city')
        .trim()
        .notEmpty()
        .withMessage('La ciudad es obligatoria'),

    body('address.province')
        .trim()
        .notEmpty()
        .withMessage('La provincia es obligatoria')
];

// Validaciones para actualizar un comercio
const updateCommerceValidator = [
    body('name')
        .optional()
        .trim()
        .notEmpty()
        .withMessage('El nombre no puede estar vacío')
        .isLength({ min: 2, max: 100 })
        .withMessage('El nombre debe tener entre 2 y 100 caracteres'),

    body('description')
        .optional()
        .trim()
        .isLength({ max: 500 })
        .withMessage('La descripción no puede superar los 500 caracteres'),

    body('type')
        .optional()
        .isMongoId()
        .withMessage('El tipo de comercio no es válido'),

    body('phone')
        .optional()
        .trim()
        .notEmpty()
        .withMessage('El teléfono no puede estar vacío')
        .isLength({ min: 7, max: 20 })
        .withMessage('El teléfono debe tener entre 7 y 20 caracteres'),

    body('email')
        .optional({ values: 'falsy' })
        .trim()
        .isEmail()
        .withMessage('El correo del comercio no es válido')
        .normalizeEmail(),

    body('address')
        .optional()
        .isObject()
        .withMessage('La dirección debe ser un objeto válido'),

    body('address.street')
        .optional()
        .trim()
        .notEmpty()
        .withMessage('La calle no puede estar vacía'),

    body('address.city')
        .optional()
        .trim()
        .notEmpty()
        .withMessage('La ciudad no puede estar vacía'),

    body('address.province')
        .optional()
        .trim()
        .notEmpty()
        .withMessage('La provincia no puede estar vacía')
];

module.exports = {
    createCommerceValidator,
    updateCommerceValidator
};
