
const express = require('express');
const router = express.Router();

const reviewController = require('../../controllers/reviewController');

const { authenticate, authorize } = require('../../middlewares/auth');

const { USER_ROLES } = require('../../utils/constants');

// Consultar reseñas de un comercio (público)
router.get(
    '/commerce/:commerceId',
    reviewController.getCommerceReviews
);

// Las siguientes operaciones requieren autenticación
router.use(authenticate);

// Solo clientes pueden crear reseñas
router.post(
    '/',
    authorize(USER_ROLES.CLIENT),
    reviewController.createReview
);

module.exports = router;
