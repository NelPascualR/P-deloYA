
const mongoose = require('mongoose');

const productSchema = new mongoose.Schema({
    commerce: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Commerce',
        required: true
    },

    category: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Category',
        required: true
    },

    name: {
        type: String,
        required: [true, 'El nombre del producto es obligatorio'],
        trim: true,
        maxlength: 120
    },

    description: {
        type: String,
        trim: true,
        maxlength: 500,
        default: ''
    },

    price: {
        type: Number,
        required: [true, 'El precio es obligatorio'],
        min: 0
    },

    image: {
        type: String,
        default: ''
    },

    stock: {
        type: Number,
        default: 0,
        min: 0
    },

    status: {
        type: String,
        enum: ['Active', 'Inactive'],
        default: 'Active'
    },

    isAvailable: {
        type: Boolean,
        default: true
    }

}, {
    timestamps: true
});

productSchema.index({ commerce: 1, category: 1 });

const Product = mongoose.model('Product', productSchema);

module.exports = Product;
