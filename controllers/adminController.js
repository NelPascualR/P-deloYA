
const User = require('../models/User');
const Commerce = require('../models/Commerce');
const Order = require('../models/Order');
const Product = require('../models/Product');
const DeliveryProfile = require('../models/DeliveryProfile');
const Notification = require('../models/Notification');

const {
    USER_STATUS,
    USER_ROLES,
    ORDER_STATUS
} = require('../utils/constants');

// Panel principal: estadísticas generales
const getDashboard = async (req, res, next) => {
    try {
        const [
            totalUsers,
            totalClients,
            totalCommerces,
            pendingCommerces,
            totalOrders,
            pendingOrders,
            completedOrders,
            totalProducts,
            availableDeliveries
        ] = await Promise.all([
            User.countDocuments(),
            User.countDocuments({ role: USER_ROLES.CLIENT }),
            Commerce.countDocuments({ status: 'Active' }),
            Commerce.countDocuments({ status: 'Pending' }),
            Order.countDocuments(),
            Order.countDocuments({ status: ORDER_STATUS.PENDING }),
            Order.countDocuments({ status: ORDER_STATUS.COMPLETED }),
            Product.countDocuments({ status: 'Active' }),
            DeliveryProfile.countDocuments({ isAvailable: true })
        ]);

        res.json({
            success: true,
            dashboard: {
                users: {
                    total: totalUsers,
                    clients: totalClients
                },
                commerces: {
                    active: totalCommerces,
                    pending: pendingCommerces
                },
                orders: {
                    total: totalOrders,
                    pending: pendingOrders,
                    completed: completedOrders
                },
                products: {
                    active: totalProducts
                },
                deliveries: {
                    available: availableDeliveries
                }
            }
        });

    } catch (error) {
        next(error);
    }
};

// Consultar todos los usuarios
const getUsers = async (req, res, next) => {
    try {
        const { role, status } = req.query;

        const filters = {};

        if (role) filters.role = role;
        if (status) filters.status = status;

        const users = await User.find(filters)
            .select('-password')
            .sort({ createdAt: -1 });

        res.json({
            success: true,
            total: users.length,
            users
        });

    } catch (error) {
        next(error);
    }
};

// Consultar todos los repartidores y sus perfiles
const getDeliveries = async (req, res, next) => {
    try {
        const users = await User.find({
            role: USER_ROLES.DELIVERY
        })
            .select('-password')
            .sort({ createdAt: -1 })
            .lean();

        const userIds = users.map(user => user._id);

        const profiles = await DeliveryProfile.find({
            user: { $in: userIds }
        }).lean();

        const profilesByUser = new Map(
            profiles.map(profile => [
                profile.user.toString(),
                profile
            ])
        );

        const deliveries = users.map(user => {
            const profile = profilesByUser.get(user._id.toString());

            return {
                ...user,
                deliveryProfile: profile
                    ? {
                        isAvailable: profile.isAvailable,
                        vehicleType: profile.vehicleType,
                        vehicleDescription: profile.vehicleDescription,
                        currentOrder: profile.currentOrder
                    }
                    : null
            };
        });

        res.json({
            success: true,
            total: deliveries.length,
            deliveries
        });

    } catch (error) {
        next(error);
    }
};

// Cambiar la disponibilidad de un repartidor
const updateDeliveryAvailability = async (req, res, next) => {
    try {
        const { isAvailable } = req.body;

        if (typeof isAvailable !== 'boolean') {
            return res.status(400).json({
                success: false,
                message: 'Debes indicar una disponibilidad válida'
            });
        }

        const delivery = await User.findOne({
            _id: req.params.id,
            role: USER_ROLES.DELIVERY
        });

        if (!delivery) {
            return res.status(404).json({
                success: false,
                message: 'No se encontró el repartidor'
            });
        }

        const profile = await DeliveryProfile.findOne({
            user: delivery._id
        });

        if (!profile) {
            return res.status(404).json({
                success: false,
                message: 'El repartidor no tiene un perfil registrado'
            });
        }

        // Solo las cuentas activas pueden estar disponibles
        if (
            isAvailable &&
            delivery.status !== USER_STATUS.ACTIVE
        ) {
            return res.status(400).json({
                success: false,
                message: 'No puedes habilitar a un repartidor con la cuenta inactiva o suspendida'
            });
        }

        // No permitir disponibilidad mientras tenga una entrega en curso
        if (isAvailable && profile.currentOrder) {
            return res.status(400).json({
                success: false,
                message: 'El repartidor tiene un pedido en curso y no puede estar disponible'
            });
        }

        profile.isAvailable = isAvailable;

        await profile.save();

        res.json({
            success: true,
            message: isAvailable
                ? 'Repartidor marcado como disponible'
                : 'Repartidor marcado como no disponible',
            deliveryProfile: {
                isAvailable: profile.isAvailable,
                currentOrder: profile.currentOrder
            }
        });

    } catch (error) {
        next(error);
    }
};

// Eliminar completamente un repartidor
const deleteDelivery = async (req, res, next) => {
    try {
        const delivery = await User.findOne({
            _id: req.params.id,
            role: USER_ROLES.DELIVERY
        });

        if (!delivery) {
            return res.status(404).json({
                success: false,
                message: 'No se encontró el repartidor'
            });
        }

        // Comprobar si tiene pedidos pendientes o en proceso
        const activeOrder = await Order.findOne({
            delivery: delivery._id,
            status: {
                $in: [
                    ORDER_STATUS.PENDING,
                    ORDER_STATUS.IN_PROGRESS
                ]
            }
        });

        if (activeOrder) {
            return res.status(400).json({
                success: false,
                message: 'No puedes eliminar este repartidor porque tiene pedidos pendientes o en proceso'
            });
        }

        // Conservar los pedidos anteriores, pero quitar la referencia
        // al usuario que será eliminado.
        await Order.updateMany(
            { delivery: delivery._id },
            { $set: { delivery: null } }
        );

        // Eliminar el perfil del repartidor
        await DeliveryProfile.deleteOne({
            user: delivery._id
        });

        // Eliminar la cuenta del repartidor
        await User.deleteOne({
            _id: delivery._id,
            role: USER_ROLES.DELIVERY
        });

        res.json({
            success: true,
            message: `El repartidor ${delivery.name} fue eliminado correctamente`
        });

    } catch (error) {
        next(error);
    }
};

// Cambiar el estado de un usuario
const updateUserStatus = async (req, res, next) => {
    try {
        const { status } = req.body;

        if (!Object.values(USER_STATUS).includes(status)) {
            return res.status(400).json({
                success: false,
                message: 'El estado seleccionado no es válido'
            });
        }

        const user = await User.findById(req.params.id);

        if (!user) {
            return res.status(404).json({
                success: false,
                message: 'No se encontró el usuario'
            });
        }

        if (user._id.toString() === req.user.id) {
            return res.status(400).json({
                success: false,
                message: 'No puedes cambiar el estado de tu propia cuenta'
            });
        }

        user.status = status;
        await user.save();

        // Si se desactiva o suspende un repartidor,
        // también se fuerza su disponibilidad a false.
        if (
            user.role === USER_ROLES.DELIVERY &&
            status !== USER_STATUS.ACTIVE
        ) {
            await DeliveryProfile.findOneAndUpdate(
                { user: user._id },
                { isAvailable: false }
            );
        }

        res.json({
            success: true,
            message: 'Estado del usuario actualizado correctamente',
            user: {
                id: user._id,
                name: user.name,
                email: user.email,
                role: user.role,
                status: user.status
            }
        });

    } catch (error) {
        next(error);
    }
};

// Consultar comercios pendientes de aprobación
const getPendingCommerces = async (req, res, next) => {
    try {
        const commerces = await Commerce.find({
            status: 'Pending'
        })
            .populate('owner', 'name email phone')
            .populate('type', 'name icon')
            .sort({ createdAt: 1 });

        res.json({
            success: true,
            total: commerces.length,
            commerces
        });

    } catch (error) {
        next(error);
    }
};

// Aprobar o rechazar un comercio
const updateCommerceStatus = async (req, res, next) => {
    try {
        const { status } = req.body;

        if (!['Active', 'Inactive'].includes(status)) {
            return res.status(400).json({
                success: false,
                message: 'El estado debe ser Active o Inactive'
            });
        }

        const commerce = await Commerce.findById(req.params.id);

        if (!commerce) {
            return res.status(404).json({
                success: false,
                message: 'No se encontró el comercio'
            });
        }

        commerce.status = status;

        await commerce.save();

        await Notification.create({
            user: commerce.owner,
            title: status === 'Active'
                ? 'Comercio aprobado'
                : 'Comercio no aprobado',
            message: status === 'Active'
                ? `Tu comercio ${commerce.name} ha sido aprobado`
                : `El estado de tu comercio ${commerce.name} ha cambiado a inactivo`,
            type: 'Commerce'
        });

        res.json({
            success: true,
            message: 'Estado del comercio actualizado correctamente',
            commerce
        });

    } catch (error) {
        next(error);
    }
};

module.exports = {
    getDashboard,
    getUsers,
    getDeliveries,
    updateDeliveryAvailability,
    deleteDelivery,
    updateUserStatus,
    getPendingCommerces,
    updateCommerceStatus
};
