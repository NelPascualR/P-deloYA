
const Address = require('../models/Address');

// Consultar las direcciones del usuario
const getAddresses = async (req, res, next) => {
    try {
        const addresses = await Address.find({
            user: req.user.id
        }).sort({ isDefault: -1, createdAt: -1 });

        res.json({
            success: true,
            addresses
        });

    } catch (error) {
        next(error);
    }
};

// Registrar una dirección
const createAddress = async (req, res, next) => {
    try {
        const {
            label,
            street,
            sector,
            city,
            province,
            reference,
            isDefault
        } = req.body;

        if (!label || !street || !city || !province) {
            return res.status(400).json({
                success: false,
                message: 'Completa el nombre, calle, ciudad y provincia'
            });
        }

        if (isDefault === true || isDefault === 'true') {
            await Address.updateMany(
                { user: req.user.id },
                { isDefault: false }
            );
        }

        const address = await Address.create({
            user: req.user.id,
            label,
            street,
            sector,
            city,
            province,
            reference,
            isDefault: isDefault === true || isDefault === 'true'
        });

        res.status(201).json({
            success: true,
            message: 'Dirección registrada correctamente',
            address
        });

    } catch (error) {
        next(error);
    }
};

// Actualizar una dirección
const updateAddress = async (req, res, next) => {
    try {
        const address = await Address.findOne({
            _id: req.params.id,
            user: req.user.id
        });

        if (!address) {
            return res.status(404).json({
                success: false,
                message: 'No se encontró la dirección'
            });
        }

        const fields = [
            'label',
            'street',
            'sector',
            'city',
            'province',
            'reference'
        ];

        fields.forEach(field => {
            if (req.body[field] !== undefined) {
                address[field] = req.body[field];
            }
        });

        if (
            req.body.isDefault === true ||
            req.body.isDefault === 'true'
        ) {
            await Address.updateMany(
                { user: req.user.id },
                { isDefault: false }
            );

            address.isDefault = true;
        }

        await address.save();

        res.json({
            success: true,
            message: 'Dirección actualizada correctamente',
            address
        });

    } catch (error) {
        next(error);
    }
};

// Eliminar una dirección
const deleteAddress = async (req, res, next) => {
    try {
        const address = await Address.findOneAndDelete({
            _id: req.params.id,
            user: req.user.id
        });

        if (!address) {
            return res.status(404).json({
                success: false,
                message: 'No se encontró la dirección'
            });
        }

        res.json({
            success: true,
            message: 'Dirección eliminada correctamente'
        });

    } catch (error) {
        next(error);
    }
};

module.exports = {
    getAddresses,
    createAddress,
    updateAddress,
    deleteAddress
};
