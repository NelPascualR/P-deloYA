
const mongoose = require('mongoose');

const categorySchema = new mongoose.Schema({
    name: {
        type: String,
        required: [true, 'El nombre de la categoría es obligatorio'],
        trim: true,
        maxlength: 80
    },

    description: {
        type: String,
        trim: true,
        maxlength: 250,
        default: ''
    },

    image: {
        type: String,
        default: ''
    },

    commerce: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Commerce',
        required: true
    },

    status: {
        type: String,
        enum: ['Active', 'Inactive'],
        default: 'Active'
    }

}, {
    timestamps: true
});

categorySchema.index({ name: 1, commerce: 1 }, { unique: true });

const Category = mongoose.model('Category', categorySchema);

module.exports = Category;
