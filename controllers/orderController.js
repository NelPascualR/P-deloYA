
const crypto = require('crypto');

const Order = require('../models/Order');
const Cart = require('../models/Cart');
const Product = require('../models/Product');
const Commerce = require('../models/Commerce');
const Address = require('../models/Address');
const DeliveryProfile = require('../models/DeliveryProfile');
const Notification = require('../models/Notification');
const User = require('../models/User');

const {
    ORDER_STATUS,
    USER_ROLES,
    USER_STATUS
} = require('../utils/constants');

// Generar número de pedido
const generateOrderNumber = () => {
    return `PY-${Date.now()}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
};

// Crear pedido desde el carrito
const createOrder = async (req, res, next) => {
    try {
        const { addressId, notes } = req.body;

        const cart = await Cart.findOne({
            user: req.user.id
        }).populate('items.product');

        if (!cart || cart.items.length === 0) {
            return res.status(400).json({
                success: false,
                message: 'Tu carrito está vacío'
            });
        }

        const commerce = await Commerce.findOne({
            _id: cart.commerce,
            status: 'Active',
            isOpen: true
        });

        if (!commerce) {
            return res.status(400).json({
                success: false,
                message: 'El comercio está cerrado o no disponible'
            });
        }

        const address = await Address.findOne({
            _id: addressId,
            user: req.user.id
        });

        if (!address) {
            return res.status(400).json({
                success: false,
                message: 'Selecciona una dirección de entrega válida'
            });
        }

        let subtotal = 0;
        const orderProducts = [];

        for (const item of cart.items) {
            const product = item.product;

            if (
                !product ||
                product.commerce.toString() !== commerce._id.toString() ||
                product.status !== 'Active' ||
                !product.isAvailable ||
                product.stock < item.quantity
            ) {
                return res.status(400).json({
                    success: false,
                    message: 'Uno o más productos ya no están disponibles en la cantidad solicitada'
                });
            }

            const productSubtotal = product.price * item.quantity;

            subtotal += productSubtotal;

            orderProducts.push({
                product: product._id,
                name: product.name,
                quantity: item.quantity,
                unitPrice: product.price,
                subtotal: productSubtotal
            });
        }

        const deliveryFee = 0;
        const total = subtotal + deliveryFee;

        const order = await Order.create({
            orderNumber: generateOrderNumber(),
            client: req.user.id,
            commerce: commerce._id,
            products: orderProducts,
            deliveryAddress: {
                street: address.street,
                sector: address.sector,
                city: address.city,
                province: address.province,
                reference: address.reference
            },
            subtotal,
            deliveryFee,
            total,
            status: ORDER_STATUS.PENDING,
            notes: notes || ''
        });

        // Descontar existencias
        for (const item of orderProducts) {
            const updatedProduct = await Product.findOneAndUpdate(
                {
                    _id: item.product,
                    stock: { $gte: item.quantity },
                    status: 'Active'
                },
                {
                    $inc: { stock: -item.quantity }
                },
                { new: true }
            );

            if (!updatedProduct) {
                await Order.deleteOne({ _id: order._id });

                return res.status(409).json({
                    success: false,
                    message: 'Las existencias cambiaron mientras se procesaba el pedido. Inténtalo nuevamente.'
                });
            }

            if (updatedProduct.stock === 0) {
                updatedProduct.isAvailable = false;
                await updatedProduct.save();
            }
        }

        // Buscar repartidor activo y disponible
        const activeDeliveries = await User.find({
            role: USER_ROLES.DELIVERY,
            status: USER_STATUS.ACTIVE
        }).select('_id');

        const activeDeliveryIds = activeDeliveries.map(user => user._id);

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
            { new: true }
        );

        if (deliveryProfile) {
            order.delivery = deliveryProfile.user;
            await order.save();
        }

        // Notificar al comercio
        await Notification.create({
            user: commerce.owner,
            title: 'Nuevo pedido recibido',
            message: `Has recibido el pedido ${order.orderNumber}`,
            type: 'Order',
            relatedOrder: order._id
        });

        // Vaciar carrito
        cart.items = [];
        cart.commerce = null;
        await cart.save();

        res.status(201).json({
            success: true,
            message: deliveryProfile
                ? 'Pedido creado y repartidor asignado'
                : 'Pedido creado. Está pendiente de asignación de repartidor.',
            order
        });

    } catch (error) {
        next(error);
    }
};

// Consultar pedidos
const getMyOrders = async (req, res, next) => {
    try {
        const orders = await Order.find({
            client: req.user.id,
            hiddenByClient: { $ne: true }
        })
            .populate('commerce', 'name logo')
            .populate('delivery', 'name phone')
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

// Consultar detalles de un pedido propio
const getOrderById = async (req, res, next) => {
    try {
        const order = await Order.findOne({
            _id: req.params.id,
            client: req.user.id,
            hiddenByClient: { $ne: true }
        })
            .populate('commerce', 'name logo phone')
            .populate('delivery', 'name phone')
            .populate('products.product', 'image');

        if (!order) {
            return res.status(404).json({
                success: false,
                message: 'No se encontró el pedido'
            });
        }

        res.json({
            success: true,
            order
        });

    } catch (error) {
        next(error);
    }
};

// Cancelar un pedido propio del cliente
const cancelMyOrder = async (req, res, next) => {
    try {
        // Solo se pueden cancelar pedidos pendientes
        const order = await Order.findOneAndUpdate(
            {
                _id: req.params.id,
                client: req.user.id,
                status: ORDER_STATUS.PENDING
            },
            {
                status: ORDER_STATUS.CANCELLED
            },
            { new: true }
        );

        if (!order) {
            return res.status(400).json({
                success: false,
                message: 'No se encontró el pedido o ya no se puede cancelar'
            });
        }

        // Devolver las cantidades al inventario
        for (const item of order.products) {
            const product = await Product.findByIdAndUpdate(
                item.product,
                {
                    $inc: { stock: item.quantity }
                },
                { new: true }
            );

            if (product) {
                product.isAvailable =
                    product.status === 'Active' && product.stock > 0;

                await product.save();
            }
        }

        // Liberar al repartidor si tenía uno asignado
        if (order.delivery) {
            const deliveryProfile = await DeliveryProfile.findOne({
                user: order.delivery,
                currentOrder: order._id
            });

            if (deliveryProfile) {
                const activeDelivery = await User.findOne({
                    _id: order.delivery,
                    role: USER_ROLES.DELIVERY,
                    status: USER_STATUS.ACTIVE
                });

                deliveryProfile.currentOrder = null;
                deliveryProfile.isAvailable = Boolean(activeDelivery);

                await deliveryProfile.save();
            }
        }

        // Notificar al comercio
        const commerce = await Commerce.findById(order.commerce);

        if (commerce) {
            await Notification.create({
                user: commerce.owner,
                title: 'Pedido cancelado',
                message: `El cliente ha cancelado el pedido ${order.orderNumber}`,
                type: 'Order',
                relatedOrder: order._id
            });
        }

        // Notificar al repartidor si estaba asignado
        if (order.delivery) {
            await Notification.create({
                user: order.delivery,
                title: 'Pedido cancelado',
                message: `El pedido ${order.orderNumber} ha sido cancelado`,
                type: 'Order',
                relatedOrder: order._id
            });
        }

        res.json({
            success: true,
            message: 'Pedido cancelado correctamente. Las existencias fueron devueltas al inventario.',
            order
        });

    } catch (error) {
        next(error);
    }
};

// Ocultar pedido del historial del cliente
const hideMyOrder = async (req, res, next) => {
    try {
        const order = await Order.findOneAndUpdate(
            {
                _id: req.params.id,
                client: req.user.id,
                status: {
                    $in: [
                        ORDER_STATUS.COMPLETED,
                        ORDER_STATUS.CANCELLED
                    ]
                }
            },
            {
                hiddenByClient: true
            },
            { new: true }
        );

        if (!order) {
            return res.status(400).json({
                success: false,
                message: 'Solo puedes ocultar pedidos completados o cancelados'
            });
        }

        res.json({
            success: true,
            message: 'Pedido ocultado de tu historial correctamente'
        });

    } catch (error) {
        next(error);
    }
};

module.exports = {
    createOrder,
    getMyOrders,
    getOrderById,
    cancelMyOrder,
    hideMyOrder
};
