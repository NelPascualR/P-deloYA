
const mongoose = require('mongoose');

const User = require('../models/User');
const Commerce = require('../models/Commerce');
const CommerceType = require('../models/CommerceType');
const Order = require('../models/Order');
const Product = require('../models/Product');
const Category = require('../models/Category');
const Favorite = require('../models/Favorite');
const Cart = require('../models/Cart');
const Review = require('../models/Review');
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

// Consultar repartidores y sus perfiles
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

// Editar los datos personales y del vehículo de un repartidor
const updateDelivery = async (req, res, next) => {
    try {
        if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
            return res.status(400).json({
                success: false,
                message: 'El identificador del repartidor no es válido'
            });
        }

        const {
            name,
            email,
            phone,
            vehicleType,
            vehicleDescription
        } = req.body;

        if (
            typeof name !== 'string' ||
            name.trim().length < 2 ||
            name.trim().length > 100
        ) {
            return res.status(400).json({
                success: false,
                message: 'El nombre debe tener entre 2 y 100 caracteres'
            });
        }

        const normalizedEmail = typeof email === 'string'
            ? email.trim().toLowerCase()
            : '';

        if (
            !normalizedEmail ||
            !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)
        ) {
            return res.status(400).json({
                success: false,
                message: 'Debes proporcionar un correo electrónico válido'
            });
        }

        if (
            phone !== undefined &&
            (typeof phone !== 'string' || phone.trim().length > 20)
        ) {
            return res.status(400).json({
                success: false,
                message: 'El teléfono no puede superar los 20 caracteres'
            });
        }

        const allowedVehicleTypes = [
            'Motorcycle',
            'Bicycle',
            'Car',
            'Other'
        ];

        if (!allowedVehicleTypes.includes(vehicleType)) {
            return res.status(400).json({
                success: false,
                message: 'El tipo de vehículo seleccionado no es válido'
            });
        }

        if (
            vehicleDescription !== undefined &&
            (
                typeof vehicleDescription !== 'string' ||
                vehicleDescription.trim().length > 120
            )
        ) {
            return res.status(400).json({
                success: false,
                message: 'La descripción del vehículo no puede superar los 120 caracteres'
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

        const existingEmail = await User.findOne({
            email: normalizedEmail,
            _id: { $ne: delivery._id }
        });

        if (existingEmail) {
            return res.status(409).json({
                success: false,
                message: 'Ese correo electrónico ya está registrado por otro usuario'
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

        // Actualizar únicamente los datos permitidos
        delivery.name = name.trim();
        delivery.email = normalizedEmail;
        delivery.phone = phone === undefined
            ? delivery.phone
            : phone.trim();

        profile.vehicleType = vehicleType;
        profile.vehicleDescription = vehicleDescription === undefined
            ? profile.vehicleDescription
            : vehicleDescription.trim();

        await delivery.save();
        await profile.save();

        res.json({
            success: true,
            message: 'Los datos del repartidor fueron actualizados correctamente',
            delivery: {
                _id: delivery._id,
                name: delivery.name,
                email: delivery.email,
                phone: delivery.phone,
                role: delivery.role,
                status: delivery.status,
                deliveryProfile: {
                    isAvailable: profile.isAvailable,
                    vehicleType: profile.vehicleType,
                    vehicleDescription: profile.vehicleDescription,
                    currentOrder: profile.currentOrder
                }
            }
        });
    } catch (error) {
        next(error);
    }
};

// Cambiar disponibilidad de un repartidor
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

        if (
            isAvailable &&
            delivery.status !== USER_STATUS.ACTIVE
        ) {
            return res.status(400).json({
                success: false,
                message: 'No puedes habilitar a un repartidor con la cuenta inactiva o suspendida'
            });
        }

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

        await Order.updateMany(
            { delivery: delivery._id },
            { $set: { delivery: null } }
        );

        await DeliveryProfile.deleteOne({
            user: delivery._id
        });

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

// Consultar comercios activos o inactivos
const getCommerces = async (req, res, next) => {
    try {
        const status = req.query.status || 'Active';

        if (!['Active', 'Inactive'].includes(status)) {
            return res.status(400).json({
                success: false,
                message: 'El filtro de estado no es válido'
            });
        }

        const commerces = await Commerce.find({ status })
            .populate('owner', 'name email phone')
            .populate('type', 'name icon')
            .sort({ createdAt: -1 });

        res.json({
            success: true,
            total: commerces.length,
            commerces
        });
    } catch (error) {
        next(error);
    }
};

// Editar los datos de un comercio desde administración
const updateCommerce = async (req, res, next) => {
    try {
        const commerce = await Commerce.findById(req.params.id);

        if (!commerce) {
            return res.status(404).json({
                success: false,
                message: 'No se encontró el comercio'
            });
        }

        const {
            name,
            description,
            phone,
            email,
            address,
            type
        } = req.body;

        if (name !== undefined) {
            if (typeof name !== 'string' || !name.trim()) {
                return res.status(400).json({
                    success: false,
                    message: 'El nombre del comercio es obligatorio'
                });
            }

            commerce.name = name.trim();
        }

        if (description !== undefined) {
            commerce.description = String(description).trim();
        }

        if (phone !== undefined) {
            commerce.phone = String(phone).trim();
        }

        if (email !== undefined) {
            const normalizedEmail = String(email).trim().toLowerCase();

            if (
                normalizedEmail &&
                !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)
            ) {
                return res.status(400).json({
                    success: false,
                    message: 'El correo del comercio no tiene un formato válido'
                });
            }

            commerce.email = normalizedEmail;
        }

        if (address !== undefined) {
            if (
                !address ||
                typeof address !== 'object' ||
                Array.isArray(address)
            ) {
                return res.status(400).json({
                    success: false,
                    message: 'La dirección enviada no es válida'
                });
            }

            const allowedAddressFields = [
                'street',
                'sector',
                'city',
                'province',
                'reference'
            ];

            for (const field of allowedAddressFields) {
                if (address[field] !== undefined) {
                    commerce.address[field] = String(address[field]).trim();
                }
            }
        }

        if (type !== undefined) {
            if (!mongoose.Types.ObjectId.isValid(type)) {
                return res.status(400).json({
                    success: false,
                    message: 'El tipo de comercio seleccionado no es válido'
                });
            }

            const commerceType = await CommerceType.findOne({
                _id: type,
                status: 'Active'
            });

            if (!commerceType) {
                return res.status(400).json({
                    success: false,
                    message: 'El tipo de comercio no existe o está inactivo'
                });
            }

            commerce.type = commerceType._id;
        }

        await commerce.save();

        const updatedCommerce = await Commerce.findById(commerce._id)
            .populate('owner', 'name email phone')
            .populate('type', 'name icon');

        res.json({
            success: true,
            message: 'Los datos del comercio fueron actualizados correctamente',
            commerce: updatedCommerce
        });
    } catch (error) {
        next(error);
    }
};

// Aprobar, desactivar o reactivar un comercio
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

        // Un comercio inactivo nunca debe permanecer abierto
        if (status === 'Inactive') {
            commerce.isOpen = false;
        }

        await commerce.save();

        await Notification.create({
            user: commerce.owner,
            title: status === 'Active'
                ? 'Comercio aprobado o reactivado'
                : 'Comercio desactivado',
            message: status === 'Active'
                ? `Tu comercio ${commerce.name} está activo nuevamente. Puedes abrirlo desde tu panel.`
                : `Tu comercio ${commerce.name} ha sido desactivado por administración.`,
            type: 'Commerce'
        });

        res.json({
            success: true,
            message: status === 'Active'
                ? 'Comercio activado correctamente'
                : 'Comercio desactivado correctamente',
            commerce
        });
    } catch (error) {
        next(error);
    }
};

// Eliminar un comercio únicamente si no tiene pedidos
const deleteCommerce = async (req, res, next) => {
    try {
        const commerce = await Commerce.findById(req.params.id);

        if (!commerce) {
            return res.status(404).json({
                success: false,
                message: 'No se encontró el comercio'
            });
        }

        const existingOrder = await Order.exists({
            commerce: commerce._id
        });

        if (existingOrder) {
            return res.status(409).json({
                success: false,
                message: 'Este comercio tiene pedidos registrados. No se puede eliminar porque debemos conservar el historial. Puedes desactivarlo en su lugar.'
            });
        }

        const products = await Product.find({
            commerce: commerce._id
        }).select('_id');

        const productIds = products.map(product => product._id);

        // Limpiar los carritos que contengan este comercio o sus productos
        const relatedCarts = await Cart.find({
            $or: [
                { commerce: commerce._id },
                { 'items.product': { $in: productIds } }
            ]
        });

        for (const cart of relatedCarts) {
            if (
                cart.commerce &&
                cart.commerce.toString() === commerce._id.toString()
            ) {
                cart.commerce = null;
                cart.items = [];
            } else {
                cart.items = cart.items.filter(item =>
                    !productIds.some(productId =>
                        productId.toString() === item.product.toString()
                    )
                );

                if (cart.items.length === 0) {
                    cart.commerce = null;
                }
            }

            await cart.save();
        }

        await Promise.all([
            Favorite.deleteMany({ commerce: commerce._id }),
            Review.deleteMany({ commerce: commerce._id }),
            Category.deleteMany({ commerce: commerce._id }),
            Product.deleteMany({ commerce: commerce._id })
        ]);

        await Commerce.deleteOne({
            _id: commerce._id
        });

        res.json({
            success: true,
            message: `El comercio ${commerce.name} y sus datos asociados fueron eliminados correctamente`
        });
    } catch (error) {
        next(error);
    }
};

module.exports = {
    getDashboard,
    getUsers,
    getDeliveries,
    updateDelivery,
    updateDeliveryAvailability,
    deleteDelivery,
    updateUserStatus,
    getPendingCommerces,
    getCommerces,
    updateCommerce,
    updateCommerceStatus,
    deleteCommerce
};
