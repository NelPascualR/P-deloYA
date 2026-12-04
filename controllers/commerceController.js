
const mongoose = require('mongoose');

const Commerce = require('../models/Commerce');
const CommerceType = require('../models/CommerceType');

const isValidId = (id) => mongoose.Types.ObjectId.isValid(id);

// Consultar los tipos de comercios activos
const getCommerceTypes = async (req, res, next) => {
    try {
        const types = await CommerceType.find({
            status: 'Active'
        })
            .select('name description icon')
            .sort({ name: 1 });

        res.json({
            success: true,
            total: types.length,
            types
        });
    } catch (error) {
        next(error);
    }
};

// Consultar los comercios activos
const getCommerces = async (req, res, next) => {
    try {
        const commerces = await Commerce.find({
            status: 'Active'
        })
            .populate('type', 'name icon')
            .populate('owner', 'name')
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

// Consultar un comercio específico
const getCommerceById = async (req, res, next) => {
    try {
        const { id } = req.params;

        if (!isValidId(id)) {
            return res.status(400).json({
                success: false,
                message: 'El identificador del comercio no es válido'
            });
        }

        const commerce = await Commerce.findOne({
            _id: id,
            status: 'Active'
        })
            .populate('type', 'name icon')
            .populate('owner', 'name');

        if (!commerce) {
            return res.status(404).json({
                success: false,
                message: 'No se encontró el comercio'
            });
        }

        res.json({
            success: true,
            commerce
        });
    } catch (error) {
        next(error);
    }
};

// Registrar un comercio
const createCommerce = async (req, res, next) => {
    try {
        const {
            name,
            description,
            type,
            phone,
            email,
            address
        } = req.body;

        const commerceType = await CommerceType.findOne({
            _id: type,
            status: 'Active'
        });

        if (!commerceType) {
            return res.status(400).json({
                success: false,
                message: 'El tipo de comercio no es válido o no está activo'
            });
        }

        const commerce = await Commerce.create({
            owner: req.user.id,
            name,
            description,
            type,
            phone,
            email,
            address,
            status: 'Pending'
        });

        res.status(201).json({
            success: true,
            message: 'Comercio registrado. Está pendiente de aprobación.',
            commerce
        });
    } catch (error) {
        next(error);
    }
};

// Consultar los comercios del propietario autenticado
const getMyCommerces = async (req, res, next) => {
    try {
        const commerces = await Commerce.find({
            owner: req.user.id
        })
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

// Actualizar un comercio propio
const updateCommerce = async (req, res, next) => {
    try {
        const { id } = req.params;

        if (!isValidId(id)) {
            return res.status(400).json({
                success: false,
                message: 'El identificador del comercio no es válido'
            });
        }

        const commerce = await Commerce.findOne({
            _id: id,
            owner: req.user.id
        });

        if (!commerce) {
            return res.status(404).json({
                success: false,
                message: 'No se encontró el comercio o no tienes permiso para modificarlo'
            });
        }

        const fields = [
            'name',
            'description',
            'phone',
            'email',
            'address'
        ];

        fields.forEach(field => {
            if (req.body[field] !== undefined) {
                commerce[field] = req.body[field];
            }
        });

        if (req.body.type !== undefined) {
            const commerceType = await CommerceType.findOne({
                _id: req.body.type,
                status: 'Active'
            });

            if (!commerceType) {
                return res.status(400).json({
                    success: false,
                    message: 'El tipo de comercio no es válido o no está activo'
                });
            }

            commerce.type = req.body.type;
        }

        await commerce.save();

        res.json({
            success: true,
            message: 'Comercio actualizado correctamente',
            commerce
        });
    } catch (error) {
        next(error);
    }
};

// Cambiar la disponibilidad del comercio
const updateCommerceAvailability = async (req, res, next) => {
    try {
        const { id } = req.params;
        const { isOpen } = req.body;

        if (!isValidId(id)) {
            return res.status(400).json({
                success: false,
                message: 'El identificador del comercio no es válido'
            });
        }

        if (typeof isOpen !== 'boolean') {
            return res.status(400).json({
                success: false,
                message: 'Debes indicar si el comercio estará abierto o cerrado'
            });
        }

        const commerce = await Commerce.findOne({
            _id: id,
            owner: req.user.id
        });

        if (!commerce) {
            return res.status(404).json({
                success: false,
                message: 'No se encontró el comercio o no tienes permiso'
            });
        }

        if (commerce.status !== 'Active' && isOpen) {
            return res.status(400).json({
                success: false,
                message: 'El comercio debe estar aprobado para poder abrirse'
            });
        }

        commerce.isOpen = isOpen;

        await commerce.save();

        res.json({
            success: true,
            message: isOpen
                ? 'El comercio está abierto'
                : 'El comercio está cerrado',
            commerce
        });

    } catch (error) {
        next(error);
    }
};

module.exports = {
    getCommerceTypes,
    getCommerces,
    getCommerceById,
    createCommerce,
    getMyCommerces,
    updateCommerce,
    updateCommerceAvailability
};