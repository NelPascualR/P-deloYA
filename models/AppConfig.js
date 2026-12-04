
const mongoose = require('mongoose');

const appConfigSchema = new mongoose.Schema({
    key: {
        type: String,
        required: true,
        unique: true,
        trim: true
    },

    value: {
        type: mongoose.Schema.Types.Mixed,
        required: true
    },

    description: {
        type: String,
        trim: true,
        default: ''
    },

    updatedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        default: null
    }

}, {
    timestamps: true
});

const AppConfig = mongoose.model('AppConfig', appConfigSchema);

module.exports = AppConfig;
