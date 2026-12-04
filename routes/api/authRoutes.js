
const express = require('express');
const router = express.Router();

const authController = require('../../controllers/authController');
const deliveryRegistrationController = require('../../controllers/deliveryRegistrationController');
const commerceRegistrationController = require('../../controllers/commerceRegistrationController');
const passwordController = require('../../controllers/passwordController');

const validate = require('../../middlewares/validate');

const {
    registerValidator,
    loginValidator
} = require('../../validators/authValidator');

// Registro de clientes
router.post(
    '/register',
    registerValidator,
    validate,
    authController.register
);

// Registro de repartidores
router.post(
    '/register-delivery',
    deliveryRegistrationController.registerDelivery
);

// Registro de comercios
router.post(
    '/register-commerce',
    commerceRegistrationController.registerCommerce
);

// Inicio de sesión
router.post(
    '/login',
    loginValidator,
    validate,
    authController.login
);

// Verificación de correo
router.get(
    '/verify-email',
    authController.verifyEmail
);

// Cerrar sesión
router.post(
    '/logout',
    authController.logout
);

// Recuperación de contraseña
router.post(
    '/forgot-password',
    passwordController.forgotPassword
);

router.post(
    '/reset-password',
    passwordController.resetPassword
);

module.exports = router;
