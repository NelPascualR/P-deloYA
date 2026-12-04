
const mongoose = require('mongoose');

const Favorite = require('../models/Favorite');
const Commerce = require('../models/Commerce');

// Comprobar si un identificador de MongoDB es válido
const isValidId = (id) => mongoose.Types.ObjectId.isValid(id);

// Consultar los comercios favoritos
const getFavorites = async (req, res, next) => {
    try {
        const favorites = await Favorite.find({
            user: req.user.id
        })
            .populate({
                path: 'commerce',
                match: { status: 'Active' },
                populate: {
                    path: 'type',
                    select: 'name icon'
                }
            })
            .sort({ createdAt: -1 });

        const validFavorites = favorites.filter(
            favorite => favorite.commerce !== null
        );

        res.json({
            success: true,
            total: validFavorites.length,
            favorites: validFavorites
        });

    } catch (error) {
        next(error);
    }
};

// Agregar un comercio a favoritos
const addFavorite = async (req, res, next) => {
    try {
        const { commerceId } = req.body;

        if (!commerceId) {
            return res.status(400).json({
                success: false,
                message: 'Debes indicar el comercio'
            });
        }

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

        const existingFavorite = await Favorite.findOne({
            user: req.user.id,
            commerce: commerceId
        });

        if (existingFavorite) {
            return res.status(409).json({
                success: false,
                message: 'Este comercio ya está en tus favoritos'
            });
        }

        const favorite = await Favorite.create({
            user: req.user.id,
            commerce: commerceId
        });

        res.status(201).json({
            success: true,
            message: 'Comercio agregado a favoritos',
            favorite
        });

    } catch (error) {
        if (error.code === 11000) {
            return res.status(409).json({
                success: false,
                message: 'Este comercio ya está en tus favoritos'
            });
        }

        next(error);
    }
};

// Eliminar un comercio de favoritos
const removeFavorite = async (req, res, next) => {
    try {
        const { commerceId } = req.params;

        if (!isValidId(commerceId)) {
            return res.status(400).json({
                success: false,
                message: 'El identificador del comercio no es válido'
            });
        }

        const favorite = await Favorite.findOneAndDelete({
            user: req.user.id,
            commerce: commerceId
        });

        if (!favorite) {
            return res.status(404).json({
                success: false,
                message: 'El comercio no está en tus favoritos'
            });
        }

        res.json({
            success: true,
            message: 'Comercio eliminado de favoritos'
        });

    } catch (error) {
        next(error);
    }
};

module.exports = {
    getFavorites,
    addFavorite,
    removeFavorite
};
