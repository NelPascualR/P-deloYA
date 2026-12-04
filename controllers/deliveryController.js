
const DeliveryProfile = require('../models/DeliveryProfile');
const Order = require('../models/Order');
const Notification = require('../models/Notification');

const { ORDER_STATUS } = require('../utils/constants');

// Consultar el perfil del repartidor
const getDeliveryProfile = async (req, res, next) => {
    try {
        const profile = await DeliveryProfile.findOne({
            user: req.user.id
        }).populate('currentOrder');

        if (!profile) {
            return res.status(404).json({
                success: false,
                message: 'No tienes un perfil de repartidor registrado'
            });
        }

        res.json({
            success: true,
            profile
        });

    } catch (error) {
        next(error);
    }
};

// Activar o desactivar la disponibilidad
const updateAvailability = async (req, res, next) => {
    try {
        const { isAvailable } = req.body;

        if (typeof isAvailable !== 'boolean') {
            return res.status(400).json({
                success: false,
                message: 'Debes indicar si estás disponible o no'
            });
        }

        let profile = await DeliveryProfile.findOne({
            user: req.user.id
        });

        if (!profile) {
            profile = await DeliveryProfile.create({
                user: req.user.id,
                isAvailable: false
            });
        }

        if (isAvailable && profile.currentOrder) {
            return res.status(400).json({
                success: false,
                message: 'Debes completar tu pedido actual antes de volver a estar disponible'
            });
        }

        profile.isAvailable = isAvailable;

        await profile.save();

        res.json({
            success: true,
            message: isAvailable
                ? 'Ahora estás disponible para recibir pedidos'
                : 'Ya no estás disponible para recibir pedidos',
            profile
        });

    } catch (error) {
        next(error);
    }
};

// Consultar los pedidos asignados al repartidor
const getMyDeliveryOrders = async (req, res, next) => {
    try {
        const orders = await Order.find({
            delivery: req.user.id
        })
            .populate('client', 'name phone')
            .populate('commerce', 'name phone address')
            .sort({ createdAt: -1 });

        res.json({
            success: true,
            total: orders.length,
            orders
        });

    } catch (error) {
        next(error);
    }
};

// Actualizar el estado de un pedido asignado
const updateDeliveryOrderStatus = async (req, res, next) => {
    try {
        const { status } = req.body;

        if (
            ![
                ORDER_STATUS.IN_PROGRESS,
                ORDER_STATUS.COMPLETED
            ].includes(status)
        ) {
            return res.status(400).json({
                success: false,
                message: 'El estado solicitado no es válido'
            });
        }

        const order = await Order.findOne({
            _id: req.params.id,
            delivery: req.user.id
        });

        if (!order) {
            return res.status(404).json({
                success: false,
                message: 'No se encontró un pedido asignado a tu cuenta'
            });
        }

        if (order.status === ORDER_STATUS.COMPLETED) {
            return res.status(400).json({
                success: false,
                message: 'Este pedido ya está completado'
            });
        }

        if (
            status === ORDER_STATUS.COMPLETED &&
            order.status !== ORDER_STATUS.IN_PROGRESS
        ) {
            return res.status(400).json({
                success: false,
                message: 'Debes iniciar el pedido antes de completarlo'
            });
        }

        order.status = status;
        await order.save();

        // Liberar al repartidor cuando termina la entrega
        if (status === ORDER_STATUS.COMPLETED) {
            await DeliveryProfile.findOneAndUpdate(
                {
                    user: req.user.id,
                    currentOrder: order._id
                },
                {
                    isAvailable: true,
                    currentOrder: null
                }
            );
        }

        // Notificar al cliente
        await Notification.create({
            user: order.client,
            title: status === ORDER_STATUS.COMPLETED
                ? 'Pedido completado'
                : 'Pedido en camino',
            message: status === ORDER_STATUS.COMPLETED
                ? `Tu pedido ${order.orderNumber} ha sido entregado`
                : `Tu pedido ${order.orderNumber} está en proceso de entrega`,
            type: 'Order',
            relatedOrder: order._id
        });

        res.json({
            success: true,
            message: 'Estado del pedido actualizado correctamente',
            order
        });

    } catch (error) {
        next(error);
    }
};

module.exports = {
    getDeliveryProfile,
    updateAvailability,
    getMyDeliveryOrders,
    updateDeliveryOrderStatus
};
