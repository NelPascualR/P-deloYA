
const mongoose = require('mongoose');

const Product = require('../models/Product');
const Category = require('../models/Category');
const Commerce = require('../models/Commerce');

const isValidId = (id) => mongoose.Types.ObjectId.isValid(id);

// Consultar productos disponibles para los clientes
const getProducts = async (req, res, next) => {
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

        const products = await Product.find({
            commerce: commerceId,
            status: 'Active',
            isAvailable: true,
            stock: { $gt: 0 }
        })
            .populate('category', 'name')
            .sort({ name: 1 });

        res.json({
            success: true,
            total: products.length,
            products
        });

    } catch (error) {
        next(error);
    }
};

// Consultar TODO el inventario del comercio propietario
const getMyProducts = async (req, res, next) => {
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
            owner: req.user.id,
            status: 'Active'
        });

        if (!commerce) {
            return res.status(403).json({
                success: false,
                message: 'No tienes permiso para consultar este inventario'
            });
        }

        const products = await Product.find({
            commerce: commerce._id
        })
            .populate('category', 'name status')
            .sort({ createdAt: -1 });

        res.json({
            success: true,
            total: products.length,
            products
        });

    } catch (error) {
        next(error);
    }
};

// Crear un producto
const createProduct = async (req, res, next) => {
    try {
        const { commerceId } = req.params;

        const {
            name,
            description,
            price,
            stock,
            category
        } = req.body;

        if (!isValidId(commerceId)) {
            return res.status(400).json({
                success: false,
                message: 'El identificador del comercio no es válido'
            });
        }

        const commerce = await Commerce.findOne({
            _id: commerceId,
            owner: req.user.id,
            status: 'Active'
        });

        if (!commerce) {
            return res.status(403).json({
                success: false,
                message: 'No tienes un comercio activo para realizar esta acción'
            });
        }

        const categoryExists = await Category.findOne({
            _id: category,
            commerce: commerce._id,
            status: 'Active'
        });

        if (!categoryExists) {
            return res.status(400).json({
                success: false,
                message: 'La categoría no existe o no pertenece a tu comercio'
            });
        }

        const productStock = Number(stock ?? 0);

        const product = await Product.create({
            commerce: commerce._id,
            category,
            name,
            description,
            price,
            stock: productStock,
            image: req.file ? `/uploads/${req.file.filename}` : '',
            isAvailable: productStock > 0
        });

        res.status(201).json({
            success: true,
            message: 'Producto creado correctamente',
            product
        });

    } catch (error) {
        next(error);
    }
};

// Actualizar un producto propio
const updateProduct = async (req, res, next) => {
    try {
        const { id } = req.params;

        if (!isValidId(id)) {
            return res.status(400).json({
                success: false,
                message: 'El identificador del producto no es válido'
            });
        }

        const product = await Product.findById(id);

        if (!product) {
            return res.status(404).json({
                success: false,
                message: 'No se encontró el producto'
            });
        }

        const commerce = await Commerce.findOne({
            _id: product.commerce,
            owner: req.user.id,
            status: 'Active'
        });

        if (!commerce) {
            return res.status(403).json({
                success: false,
                message: 'No tienes permiso para modificar este producto'
            });
        }

        const fields = [
            'name',
            'description',
            'price',
            'stock'
        ];

        fields.forEach(field => {
            if (req.body[field] !== undefined) {
                product[field] = req.body[field];
            }
        });

        if (req.body.category !== undefined) {
            const category = await Category.findOne({
                _id: req.body.category,
                commerce: commerce._id,
                status: 'Active'
            });

            if (!category) {
                return res.status(400).json({
                    success: false,
                    message: 'La categoría seleccionada no es válida'
                });
            }

            product.category = category._id;
        }

        if (req.file) {
            product.image = `/uploads/${req.file.filename}`;
        }

        if (req.body.isAvailable !== undefined) {
            const requestedAvailability =
                req.body.isAvailable === true ||
                req.body.isAvailable === 'true';

            product.isAvailable =
                requestedAvailability && Number(product.stock) > 0;

        } else if (Number(product.stock) <= 0) {
            product.isAvailable = false;
        }

        await product.save();

        res.json({
            success: true,
            message: 'Producto actualizado correctamente',
            product
        });

    } catch (error) {
        next(error);
    }
};

// Desactivar un producto propio
const deleteProduct = async (req, res, next) => {
    try {
        const { id } = req.params;

        if (!isValidId(id)) {
            return res.status(400).json({
                success: false,
                message: 'El identificador del producto no es válido'
            });
        }

        const product = await Product.findById(id);

        if (!product) {
            return res.status(404).json({
                success: false,
                message: 'No se encontró el producto'
            });
        }

        const commerce = await Commerce.findOne({
            _id: product.commerce,
            owner: req.user.id,
            status: 'Active'
        });

        if (!commerce) {
            return res.status(403).json({
                success: false,
                message: 'No tienes permiso para desactivar este producto'
            });
        }

        product.status = 'Inactive';
        product.isAvailable = false;

        await product.save();

        res.json({
            success: true,
            message: 'Producto desactivado correctamente'
        });

    } catch (error) {
        next(error);
    }
};

module.exports = {
    getProducts,
    getMyProducts,
    createProduct,
    updateProduct,
    deleteProduct
};
