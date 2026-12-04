
const mongoose = require('mongoose');

const commerceTypeSchema = new mongoose.Schema({
    name: {
        type: String,
        required: [true, 'El nombre del tipo de comercio es obligatorio'],
        unique: true,
        trim: true,
        maxlength: 60
    },

    description: {
        type: String,
        trim: true,
        maxlength: 250,
        default: ''
    },

    icon: {
        type: String,
        default: 'store'
    },

    status: {
        type: String,
        enum: ['Active', 'Inactive'],
        default: 'Active'
    }

}, {
    timestamps: true
});

const CommerceType = mongoose.model('CommerceType', commerceTypeSchema);

module.exports = CommerceType;
