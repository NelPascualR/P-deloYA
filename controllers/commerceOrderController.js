
const Commerce = require('../models/Commerce');
const Order = require('../models/Order');
const DeliveryProfile = require('../models/DeliveryProfile');
const User = require('../models/User');
const Notification = require('../models/Notification');

const { ORDER_STATUS, USER_ROLES, USER_STATUS } = require('../utils/constants');

// Consultar los pedidos de los comercios del propietario
const getMyCommerceOrders = async (req, res, next) => {
    try {
        const commerces = await Commerce.find({
            owner: req.user.id
        }).select('_id');

        const commerceIds = commerces.map(commerce => commerce._id);

        const orders = await Order.find({
            commerce: { $in: commerceIds }
        })
            .populate('client', 'name email phone')
            .populate('commerce', 'name')
            .populate('delivery', 'name phone')
            .populate('products.product', 'image')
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

// Asignar un repartidor disponible a un pedido pendiente
const assignDelivery = async (req, res, next) => {
    try {
        const commerces = await Commerce.find({
            owner: req.user.id
        }).select('_id');

        const commerceIds = commerces.map(commerce => commerce._id);

        const order = await Order.findOne({
            _id: req.params.id,
            commerce: { $in: commerceIds },
            status: ORDER_STATUS.PENDING,
            delivery: null
        });

        if (!order) {
            return res.status(404).json({
                success: false,
                message: 'No se encontró un pedido pendiente sin repartidor en tus comercios'
            });
        }

        // Buscar únicamente perfiles de repartidores con cuentas activas
        const activeDeliveries = await User.find({
            role: USER_ROLES.DELIVERY,
            status: USER_STATUS.ACTIVE
        }).select('_id');

        const activeDeliveryIds = activeDeliveries.map(user => user._id);

        // Reservar un repartidor disponible
        const deliveryProfile = await DeliveryProfile.findOneAndUpdate(
            {
                user: { $in: activeDeliveryIds },
                isAvailable: true,
                currentOrder: null
            },
            {
                isAvailable: false,
                currentOrder: order._id
            },
            {
                new: true
            }
        );

        if (!deliveryProfile) {
            return res.status(409).json({
                success: false,
                message: 'No hay repartidores activos y disponibles en este momento'
            });
        }

        order.delivery = deliveryProfile.user;
        await order.save();

        // Notificar al cliente
        await Notification.create({
            user: order.client,
            title: 'Repartidor asignado',
            message: `Tu pedido ${order.orderNumber} ya tiene un repartidor asignado`,
            type: 'Order',
            relatedOrder: order._id
        });

        // Notificar al repartidor
        await Notification.create({
            user: deliveryProfile.user,
            title: 'Nuevo pedido asignado',
            message: `Se te ha asignado el pedido ${order.orderNumber}`,
            type: 'Order',
            relatedOrder: order._id
        });

        res.json({
            success: true,
            message: 'Repartidor asignado correctamente',
            order
        });

    } catch (error) {
        next(error);
    }
};

// Cancelar un pedido desde el panel del comercio
const cancelCommerceOrder = async (req, res, next) => {
    try {
        const commerces = await Commerce.find({
            owner: req.user.id
        }).select('_id');

        const commerceIds = commerces.map(commerce => commerce._id);

        const order = await Order.findOne({
            _id: req.params.id,
            commerce: { $in: commerceIds }
        });

        if (!order) {
            return res.status(404).json({
                success: false,
                message: 'No se encontró el pedido en tus comercios'
            });
        }

        if (order.status !== ORDER_STATUS.PENDING) {
            return res.status(400).json({
                success: false,
                message: 'Solo se pueden cancelar pedidos pendientes'
            });
        }

        // Cambiar el estado del pedido
        order.status = ORDER_STATUS.CANCELLED;
        await order.save();

        // Liberar el perfil del repartidor, si tenía uno asignado
        if (order.delivery) {
            const deliveryProfile = await DeliveryProfile.findOne({
                user: order.delivery,
                currentOrder: order._id
            });

            if (deliveryProfile) {
                const activeDelivery = await User.findOne({
                    _id: deliveryProfile.user,
                    role: USER_ROLES.DELIVERY,
                    status: USER_STATUS.ACTIVE
                });

                deliveryProfile.currentOrder = null;
                deliveryProfile.isAvailable = Boolean(activeDelivery);

                await deliveryProfile.save();
            }
        }

        // Notificar al cliente
        await Notification.create({
            user: order.client,
            title: 'Pedido cancelado',
            message: `Tu pedido ${order.orderNumber} ha sido cancelado por el comercio`,
            type: 'Order',
            relatedOrder: order._id
        });

        // Notificar al repartidor, si estaba asignado
        if (order.delivery) {
            await Notification.create({
                user: order.delivery,
                title: 'Pedido cancelado',
                message: `El pedido ${order.orderNumber} que tenías asignado fue cancelado`,
                type: 'Order',
                relatedOrder: order._id
            });
        }

        res.json({
            success: true,
            message: 'Pedido cancelado correctamente',
            order
        });

    } catch (error) {
        next(error);
    }
};

module.exports = {
    getMyCommerceOrders,
    assignDelivery,
    cancelCommerceOrder
};
