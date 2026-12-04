
const mongoose = require('mongoose');

const Cart = require('../models/Cart');
const Product = require('../models/Product');
const Commerce = require('../models/Commerce');

// Comprobar si un identificador de MongoDB es válido
const isValidId = (id) => mongoose.Types.ObjectId.isValid(id);

// Consultar el carrito
const getCart = async (req, res, next) => {
    try {
        const cart = await Cart.findOne({
            user: req.user.id
        })
            .populate({
                path: 'items.product',
                select: 'name description price image stock status isAvailable'
            })
            .populate({
                path: 'commerce',
                select: 'name logo'
            });

        if (!cart) {
            return res.json({
                success: true,
                cart: null,
                total: 0
            });
        }

        const total = cart.items.reduce((sum, item) => {
            if (!item.product) return sum;

            return sum + item.product.price * item.quantity;
        }, 0);

        res.json({
            success: true,
            cart,
            total
        });

    } catch (error) {
        next(error);
    }
};

// Agregar un producto al carrito
const addToCart = async (req, res, next) => {
    try {
        const { productId, quantity = 1 } = req.body;

        if (!productId || !isValidId(productId)) {
            return res.status(400).json({
                success: false,
                message: 'Debes proporcionar un identificador de producto válido'
            });
        }

        const parsedQuantity = Number(quantity);

        if (
            !Number.isInteger(parsedQuantity) ||
            parsedQuantity < 1
        ) {
            return res.status(400).json({
                success: false,
                message: 'La cantidad debe ser un número entero mayor que cero'
            });
        }

        const product = await Product.findOne({
            _id: productId,
            status: 'Active',
            isAvailable: true
        });

        if (!product) {
            return res.status(404).json({
                success: false,
                message: 'El producto no está disponible'
            });
        }

        const commerce = await Commerce.findOne({
            _id: product.commerce,
            status: 'Active',
            isOpen: true
        });

        if (!commerce) {
            return res.status(400).json({
                success: false,
                message: 'El comercio está cerrado o no disponible'
            });
        }

        if (parsedQuantity > product.stock) {
            return res.status(400).json({
                success: false,
                message: 'No hay suficientes unidades disponibles'
            });
        }

        let cart = await Cart.findOne({
            user: req.user.id
        });

        if (!cart) {
            cart = new Cart({
                user: req.user.id,
                commerce: commerce._id,
                items: []
            });
        }

        // Recuperar el comercio si el carrito existe pero no tiene uno asignado
if (!cart.commerce) {
    cart.commerce = commerce._id;
}

        if (
            cart.commerce &&
            cart.commerce.toString() !== commerce._id.toString()
        ) {
            return res.status(400).json({
                success: false,
                message: 'Solo puedes comprar productos de un comercio por pedido. Vacía el carrito para cambiar de comercio.'
            });
        }

        const existingItem = cart.items.find(
            item => item.product.toString() === productId
        );

        const newQuantity = existingItem
            ? existingItem.quantity + parsedQuantity
            : parsedQuantity;

        if (newQuantity > product.stock) {
            return res.status(400).json({
                success: false,
                message: 'La cantidad supera las existencias disponibles'
            });
        }

        if (existingItem) {
            existingItem.quantity = newQuantity;
        } else {
            cart.items.push({
                product: product._id,
                quantity: parsedQuantity
            });
        }

        await cart.save();

        res.status(200).json({
            success: true,
            message: 'Producto agregado al carrito',
            cart
        });

    } catch (error) {
        next(error);
    }
};

// Actualizar la cantidad de un producto
const updateCartItem = async (req, res, next) => {
    try {
        const { productId } = req.params;
        const { quantity } = req.body;

        if (!isValidId(productId)) {
            return res.status(400).json({
                success: false,
                message: 'El identificador del producto no es válido'
            });
        }

        const parsedQuantity = Number(quantity);

        if (
            quantity === undefined ||
            quantity === null ||
            quantity === '' ||
            !Number.isInteger(parsedQuantity) ||
            parsedQuantity < 1
        ) {
            return res.status(400).json({
                success: false,
                message: 'La cantidad debe ser un número entero mayor que cero'
            });
        }

        const cart = await Cart.findOne({
            user: req.user.id
        });

        if (!cart) {
            return res.status(404).json({
                success: false,
                message: 'No tienes un carrito registrado'
            });
        }

        const item = cart.items.find(
            item => item.product.toString() === productId
        );

        if (!item) {
            return res.status(404).json({
                success: false,
                message: 'No se encontró el producto en el carrito'
            });
        }

        const product = await Product.findById(productId);

        if (
            !product ||
            product.status !== 'Active' ||
            !product.isAvailable ||
            product.commerce.toString() !== cart.commerce.toString() ||
            parsedQuantity > product.stock
        ) {
            return res.status(400).json({
                success: false,
                message: 'La cantidad solicitada no está disponible'
            });
        }

        item.quantity = parsedQuantity;

        await cart.save();

        res.json({
            success: true,
            message: 'Carrito actualizado correctamente',
            cart
        });

    } catch (error) {
        next(error);
    }
};

// Eliminar un producto del carrito
const removeCartItem = async (req, res, next) => {
    try {
        const { productId } = req.params;

        if (!isValidId(productId)) {
            return res.status(400).json({
                success: false,
                message: 'El identificador del producto no es válido'
            });
        }

        const cart = await Cart.findOne({
            user: req.user.id
        });

        if (!cart) {
            return res.status(404).json({
                success: false,
                message: 'No tienes un carrito registrado'
            });
        }

        const itemExists = cart.items.some(
            item => item.product.toString() === productId
        );

        if (!itemExists) {
            return res.status(404).json({
                success: false,
                message: 'No se encontró el producto en el carrito'
            });
        }

        cart.items = cart.items.filter(
            item => item.product.toString() !== productId
        );

        if (cart.items.length === 0) {
            cart.commerce = null;
        }

        await cart.save();

        res.json({
            success: true,
            message: 'Producto eliminado del carrito',
            cart
        });

    } catch (error) {
        next(error);
    }
};

// Vaciar el carrito
const clearCart = async (req, res, next) => {
    try {
        const cart = await Cart.findOne({
            user: req.user.id
        });

        if (!cart) {
            return res.status(404).json({
                success: false,
                message: 'No tienes un carrito registrado'
            });
        }

        cart.items = [];
        cart.commerce = null;

        await cart.save();

        res.json({
            success: true,
            message: 'Carrito vaciado correctamente'
        });

    } catch (error) {
        next(error);
    }
};

module.exports = {
    getCart,
    addToCart,
    updateCartItem,
    removeCartItem,
    clearCart
};
