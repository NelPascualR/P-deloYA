
const Review = require('../models/Review');
const Order = require('../models/Order');
const Commerce = require('../models/Commerce');

// Consultar las valoraciones de un comercio
const getCommerceReviews = async (req, res, next) => {
    try {
        const commerce = await Commerce.findOne({
            _id: req.params.commerceId,
            status: 'Active'
        });

        if (!commerce) {
            return res.status(404).json({
                success: false,
                message: 'No se encontró el comercio'
            });
        }

        const reviews = await Review.find({
            commerce: commerce._id
        })
            .populate('client', 'name')
            .sort({ createdAt: -1 });

        const averageRating = reviews.length
            ? reviews.reduce((sum, review) => sum + review.rating, 0) / reviews.length
            : 0;

        res.json({
            success: true,
            total: reviews.length,
            averageRating: Number(averageRating.toFixed(2)),
            reviews
        });

    } catch (error) {
        next(error);
    }
};

// Crear una valoración
const createReview = async (req, res, next) => {
    try {
        const { rating, comment } = req.body;

        const numericRating = Number(rating);

        if (
            !Number.isInteger(numericRating) ||
            numericRating < 1 ||
            numericRating > 5
        ) {
            return res.status(400).json({
                success: false,
                message: 'La calificación debe ser un número entero entre 1 y 5'
            });
        }

        const order = await Order.findOne({
            _id: req.body.orderId,
            client: req.user.id,
            status: 'Completed'
        });

        if (!order) {
            return res.status(400).json({
                success: false,
                message: 'Solo puedes valorar pedidos que hayas recibido'
            });
        }

        const existingReview = await Review.findOne({
            order: order._id
        });

        if (existingReview) {
            return res.status(409).json({
                success: false,
                message: 'Este pedido ya tiene una valoración'
            });
        }

        const review = await Review.create({
            client: req.user.id,
            commerce: order.commerce,
            order: order._id,
            rating: numericRating,
            comment: comment || ''
        });

        res.status(201).json({
            success: true,
            message: 'Valoración registrada correctamente',
            review
        });

    } catch (error) {
        if (error.code === 11000) {
            return res.status(409).json({
                success: false,
                message: 'Este pedido ya tiene una valoración'
            });
        }

        next(error);
    }
};

// Consultar las valoraciones realizadas por el cliente
const getMyReviews = async (req, res, next) => {
    try {
        const reviews = await Review.find({
            client: req.user.id
        })
            .populate('commerce', 'name logo')
            .populate('order', 'orderNumber')
            .sort({ createdAt: -1 });

        res.json({
            success: true,
            total: reviews.length,
            reviews
        });

    } catch (error) {
        next(error);
    }
};

module.exports = {
    getCommerceReviews,
    createReview,
    getMyReviews
};
