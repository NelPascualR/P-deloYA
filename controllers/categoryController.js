
const mongoose = require('mongoose');

const Category = require('../models/Category');
const Commerce = require('../models/Commerce');

// Comprobar si un identificador de MongoDB es válido
const isValidId = (id) => mongoose.Types.ObjectId.isValid(id);

// Consultar las categorías activas de un comercio
const getCategories = async (req, res, next) => {
    try {
        const { commerceId } = req.params;

        if (!isValidId(commerceId)) {
            return res.status(400).json({
                success: false,
                message: 'El identificador del comercio no es válido'
            });
        }

        const commerce = await Commerce.findOne({
            _id: commerceId,
            status: 'Active'
        });

        if (!commerce) {
            return res.status(404).json({
                success: false,
                message: 'No se encontró el comercio'
            });
        }

        const categories = await Category.find({
            commerce: commerceId,
            status: 'Active'
        }).sort({ name: 1 });

        res.json({
            success: true,
            total: categories.length,
            categories
        });

    } catch (error) {
        next(error);
    }
};

// Crear una categoría
const createCategory = async (req, res, next) => {
    try {
        const { commerceId } = req.params;
        const { name, description, image } = req.body;

        if (!isValidId(commerceId)) {
            return res.status(400).json({
                success: false,
                message: 'El identificador del comercio no es válido'
            });
        }

        const commerce = await Commerce.findOne({
            _id: commerceId,
            owner: req.user.id
        });

        if (!commerce) {
            return res.status(404).json({
                success: false,
                message: 'No se encontró tu comercio'
            });
        }

        if (commerce.status !== 'Active') {
            return res.status(403).json({
                success: false,
                message: 'Tu comercio todavía no está aprobado'
            });
        }

        const category = await Category.create({
            name,
            description,
            image,
            commerce: commerce._id
        });

        res.status(201).json({
            success: true,
            message: 'Categoría creada correctamente',
            category
        });

    } catch (error) {
        if (error.code === 11000) {
            return res.status(409).json({
                success: false,
                message: 'Ya existe una categoría con ese nombre en el comercio'
            });
        }

        next(error);
    }
};

// Actualizar una categoría propia
const updateCategory = async (req, res, next) => {
    try {
        const { id } = req.params;

        if (!isValidId(id)) {
            return res.status(400).json({
                success: false,
                message: 'El identificador de la categoría no es válido'
            });
        }

        const category = await Category.findById(id);

        if (!category) {
            return res.status(404).json({
                success: false,
                message: 'No se encontró la categoría'
            });
        }

        const commerce = await Commerce.findOne({
            _id: category.commerce,
            owner: req.user.id,
            status: 'Active'
        });

        if (!commerce) {
            return res.status(403).json({
                success: false,
                message: 'No tienes permiso para modificar esta categoría'
            });
        }

        if (req.body.name !== undefined) {
            category.name = req.body.name;
        }

        if (req.body.description !== undefined) {
            category.description = req.body.description;
        }

        if (req.body.image !== undefined) {
            category.image = req.body.image;
        }

        await category.save();

        res.json({
            success: true,
            message: 'Categoría actualizada correctamente',
            category
        });

    } catch (error) {
        if (error.code === 11000) {
            return res.status(409).json({
                success: false,
                message: 'Ya existe una categoría con ese nombre en el comercio'
            });
        }

        next(error);
    }
};

// Desactivar una categoría propia
const deleteCategory = async (req, res, next) => {
    try {
        const { id } = req.params;

        if (!isValidId(id)) {
            return res.status(400).json({
                success: false,
                message: 'El identificador de la categoría no es válido'
            });
        }

        const category = await Category.findById(id);

        if (!category) {
            return res.status(404).json({
                success: false,
                message: 'No se encontró la categoría'
            });
        }

        const commerce = await Commerce.findOne({
            _id: category.commerce,
            owner: req.user.id,
            status: 'Active'
        });

        if (!commerce) {
            return res.status(403).json({
                success: false,
                message: 'No tienes permiso para desactivar esta categoría'
            });
        }

        category.status = 'Inactive';
        await category.save();

        res.json({
            success: true,
            message: 'Categoría desactivada correctamente'
        });

    } catch (error) {
        next(error);
    }
};

module.exports = {
    getCategories,
    createCategory,
    updateCategory,
    deleteCategory
};
