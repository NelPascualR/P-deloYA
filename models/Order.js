
const mongoose = require('mongoose');

const { ORDER_STATUS } = require('../utils/constants');

const orderSchema = new mongoose.Schema({
    orderNumber: {
        type: String,
        unique: true,
        required: true
    },

    client: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },

    commerce: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Commerce',
        required: true
    },

    delivery: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        default: null
    },

    products: [{
        product: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Product',
            required: true
        },

        name: {
            type: String,
            required: true
        },

        quantity: {
            type: Number,
            required: true,
            min: 1
        },

        unitPrice: {
            type: Number,
            required: true,
            min: 0
        },

        subtotal: {
            type: Number,
            required: true,
            min: 0
        }
    }],

    deliveryAddress: {
        street: {
            type: String,
            required: true
        },
        sector: {
            type: String,
            default: ''
        },
        city: {
            type: String,
            required: true
        },
        province: {
            type: String,
            required: true
        },
        reference: {
            type: String,
            default: ''
        }
    },

    subtotal: {
        type: Number,
        required: true,
        min: 0
    },

    deliveryFee: {
        type: Number,
        default: 0,
        min: 0
    },

    total: {
        type: Number,
        required: true,
        min: 0
    },

    status: {
        type: String,
        enum: Object.values(ORDER_STATUS),
        default: ORDER_STATUS.PENDING
    },

        // Indica si el cliente ha ocultado el pedido de su pantalla
    hiddenByClient: {
        type: Boolean,
        default: false
    },

    notes: {
        type: String,
        trim: true,
        maxlength: 500,
        default: ''
    }

}, {
    timestamps: true
});

const Order = mongoose.model('Order', orderSchema);

module.exports = Order;
