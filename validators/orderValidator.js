
const { body } = require('express-validator');

const createOrderValidator = [
    body('commerce')
        .notEmpty()
        .withMessage('Debes seleccionar un comercio')
        .isMongoId()
        .withMessage('El comercio seleccionado no es válido'),

    body('products')
        .isArray({ min: 1 })
        .withMessage('El pedido debe contener al menos un producto'),

    body('products.*.product')
        .notEmpty()
        .withMessage('Cada producto debe tener un identificador')
        .isMongoId()
        .withMessage('El identificador del producto no es válido'),

    body('products.*.quantity')
        .isInt({ min: 1 })
        .withMessage('La cantidad debe ser un número entero mayor que cero'),

    body('deliveryAddress.street')
        .trim()
        .notEmpty()
        .withMessage('La calle de entrega es obligatoria'),

    body('deliveryAddress.city')
        .trim()
        .notEmpty()
        .withMessage('La ciudad de entrega es obligatoria'),

    body('deliveryAddress.province')
        .trim()
        .notEmpty()
        .withMessage('La provincia de entrega es obligatoria'),

    body('notes')
        .optional({ values: 'falsy' })
        .trim()
        .isLength({ max: 500 })
        .withMessage('Las notas no pueden superar los 500 caracteres')
];

module.exports = {
    createOrderValidator
};
