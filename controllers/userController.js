
const User = require('../models/User');

// Consultar el perfil del usuario autenticado
const getProfile = async (req, res, next) => {
    try {
        const user = await User.findById(req.user.id)
            .select('-password');

        if (!user) {
            return res.status(404).json({
                success: false,
                message: 'No se encontró el usuario'
            });
        }

        res.json({
            success: true,
            user
        });

    } catch (error) {
        next(error);
    }
};

// Actualizar información del perfil
const updateProfile = async (req, res, next) => {
    try {
        const { name, phone } = req.body;

        const user = await User.findById(req.user.id);

        if (!user) {
            return res.status(404).json({
                success: false,
                message: 'No se encontró el usuario'
            });
        }

        if (name !== undefined) {
            if (typeof name !== 'string' || name.trim().length < 2 || name.trim().length > 100) {
                return res.status(400).json({
                    success: false,
                    message: 'El nombre debe tener entre 2 y 100 caracteres'
                });
            }

            user.name = name.trim();
        }

        if (phone !== undefined) {
            user.phone = phone.trim();
        }

        await user.save();

        res.json({
            success: true,
            message: 'Perfil actualizado correctamente',
            user: {
                id: user._id,
                name: user.name,
                email: user.email,
                phone: user.phone,
                role: user.role,
                profileImage: user.profileImage
            }
        });

    } catch (error) {
        next(error);
    }
};

// Actualizar fotografía de perfil
const updateProfileImage = async (req, res, next) => {
    try {
        if (!req.file) {
            return res.status(400).json({
                success: false,
                message: 'Debes seleccionar una imagen'
            });
        }

        const user = await User.findById(req.user.id);

        if (!user) {
            return res.status(404).json({
                success: false,
                message: 'No se encontró el usuario'
            });
        }

        user.profileImage = `/uploads/${req.file.filename}`;

        await user.save();

        res.json({
            success: true,
            message: 'Fotografía de perfil actualizada',
            profileImage: user.profileImage
        });

    } catch (error) {
        next(error);
    }
};

module.exports = {
    getProfile,
    updateProfile,
    updateProfileImage
};
