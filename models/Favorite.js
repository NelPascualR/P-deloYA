
const mongoose = require('mongoose');

const favoriteSchema = new mongoose.Schema({
    user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },

    commerce: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Commerce',
        required: true
    }

}, {
    timestamps: true
});

// Evitar que un cliente guarde dos veces el mismo comercio
favoriteSchema.index(
    { user: 1, commerce: 1 },
    { unique: true }
);

const Favorite = mongoose.model('Favorite', favoriteSchema);

module.exports = Favorite;
