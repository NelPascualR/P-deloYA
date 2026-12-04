
const AppConfig = require('../models/AppConfig');
const CommerceType = require('../models/CommerceType');

// Consultar todas las configuraciones
const getConfigurations = async (req, res, next) => {
    try {
        const configurations = await AppConfig.find()
            .sort({ key: 1 });

        res.json({
            success: true,
            total: configurations.length,
            configurations
        });

    } catch (error) {
        next(error);
    }
};

// Crear o actualizar una configuración
const saveConfiguration = async (req, res, next) => {
    try {
        const { key, value, description } = req.body;

        if (!key || value === undefined) {
            return res.status(400).json({
                success: false,
                message: 'La clave y el valor son obligatorios'
            });
        }

        const configuration = await AppConfig.findOneAndUpdate(
            { key },
            {
                value,
                description: description || '',
                updatedBy: req.user.id
            },
            {
                new: true,
                upsert: true,
                runValidators: true,
                setDefaultsOnInsert: true
            }
        );

        res.json({
            success: true,
            message: 'Configuración guardada correctamente',
            configuration
        });

    } catch (error) {
        next(error);
    }
};

// Eliminar una configuración
const deleteConfiguration = async (req, res, next) => {
    try {
        const configuration = await AppConfig.findByIdAndDelete(
            req.params.id
        );

        if (!configuration) {
            return res.status(404).json({
                success: false,
                message: 'No se encontró la configuración'
            });
        }

        res.json({
            success: true,
            message: 'Configuración eliminada correctamente'
        });

    } catch (error) {
        next(error);
    }
};

// Consultar tipos de comercios
const getCommerceTypes = async (req, res, next) => {
    try {
        const types = await CommerceType.find()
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

// Crear un tipo de comercio
const createCommerceType = async (req, res, next) => {
    try {
        const { name, description, icon } = req.body;

        const type = await CommerceType.create({
            name,
            description,
            icon
        });

        res.status(201).json({
            success: true,
            message: 'Tipo de comercio creado correctamente',
            type
        });

    } catch (error) {
        if (error.code === 11000) {
            return res.status(409).json({
                success: false,
                message: 'Ya existe un tipo de comercio con ese nombre'
            });
        }

        next(error);
    }
};

// Actualizar un tipo de comercio
const updateCommerceType = async (req, res, next) => {
    try {
        const { name, description, icon, status } = req.body;

        const type = await CommerceType.findById(req.params.id);

        if (!type) {
            return res.status(404).json({
                success: false,
                message: 'No se encontró el tipo de comercio'
            });
        }

        if (name !== undefined) type.name = name;
        if (description !== undefined) type.description = description;
        if (icon !== undefined) type.icon = icon;
        if (status !== undefined) type.status = status;

        await type.save();

        res.json({
            success: true,
            message: 'Tipo de comercio actualizado correctamente',
            type
        });

    } catch (error) {
        if (error.code === 11000) {
            return res.status(409).json({
                success: false,
                message: 'Ya existe un tipo de comercio con ese nombre'
            });
        }

        next(error);
    }
};

// Desactivar un tipo de comercio
const deleteCommerceType = async (req, res, next) => {
    try {
        const type = await CommerceType.findById(req.params.id);

        if (!type) {
            return res.status(404).json({
                success: false,
                message: 'No se encontró el tipo de comercio'
            });
        }

        type.status = 'Inactive';

        await type.save();

        res.json({
            success: true,
            message: 'Tipo de comercio desactivado correctamente'
        });

    } catch (error) {
        next(error);
    }
};

module.exports = {
    getConfigurations,
    saveConfiguration,
    deleteConfiguration,
    getCommerceTypes,
    createCommerceType,
    updateCommerceType,
    deleteCommerceType
};
