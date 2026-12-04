
const { body } = require('express-validator');

// Validaciones para registrar una cuenta
const registerValidator = [
    body('name')
        .trim()
        .notEmpty()
        .withMessage('El nombre es obligatorio')
        .isLength({ min: 2, max: 100 })
        .withMessage('El nombre debe tener entre 2 y 100 caracteres'),

    body('email')
        .trim()
        .notEmpty()
        .withMessage('El correo electrónico es obligatorio')
        .isEmail()
        .withMessage('Debes introducir un correo electrónico válido')
        .customSanitizer(value => value.toLowerCase()),

    body('password')
        .isLength({ min: 8 })
        .withMessage('La contraseña debe tener al menos 8 caracteres')
];

// Validaciones para iniciar sesión
const loginValidator = [
    body('email')
        .trim()
        .notEmpty()
        .withMessage('El correo electrónico es obligatorio')
        .isEmail()
        .withMessage('El correo electrónico no es válido')
        .customSanitizer(value => value.toLowerCase()),

    body('password')
        .notEmpty()
        .withMessage('La contraseña es obligatoria')
];

module.exports = {
    registerValidator,
    loginValidator
};
