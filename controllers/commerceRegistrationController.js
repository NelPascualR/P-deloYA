
const mongoose = require('mongoose');

const User = require('../models/User');
const Commerce = require('../models/Commerce');
const CommerceType = require('../models/CommerceType');
const VerificationToken = require('../models/VerificationToken');

const {
    generateToken,
    hashToken,
    getExpirationDate
} = require('../services/tokenService');

const { sendEmail } = require('../services/emailService');

// Registrar al propietario y su comercio
const registerCommerce = async (req, res, next) => {
    let user;

    try {
        const {
            ownerName,
            ownerEmail,
            ownerPassword,
            commerceName,
            commerceDescription,
            commerceType,
            customCommerceType,
            commercePhone,
            commerceEmail,
            street,
            sector,
            city,
            province,
            reference
        } = req.body;

        // Validar los datos del propietario
        if (
            !ownerName ||
            !ownerEmail ||
            !ownerPassword ||
            ownerName.trim().length < 2 ||
            ownerPassword.length < 8
        ) {
            return res.status(400).json({
                success: false,
                message: 'Completa correctamente los datos del propietario. La contraseña debe tener al menos 8 caracteres.'
            });
        }

        // Validar los datos obligatorios del comercio
        if (
            !commerceName ||
            !commercePhone ||
            !street ||
            !city ||
            !province
        ) {
            return res.status(400).json({
                success: false,
                message: 'Completa todos los campos obligatorios del comercio.'
            });
        }

        // Resolver el tipo de comercio seleccionado
        let type;

        if (customCommerceType && customCommerceType.trim()) {
            const normalizedCustomType = customCommerceType.trim();

            if (normalizedCustomType.length > 60) {
                return res.status(400).json({
                    success: false,
                    message: 'El tipo de comercio no puede superar los 60 caracteres.'
                });
            }

            // Buscar un tipo personalizado existente, ignorando mayúsculas y minúsculas
            type = await CommerceType.findOne({
                name: {
                    $regex: `^${normalizedCustomType.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`,
                    $options: 'i'
                }
            });

            // Crear el tipo personalizado si todavía no existe
            if (!type) {
                try {
                    type = await CommerceType.create({
                        name: normalizedCustomType,
                        description: `Tipo de comercio personalizado: ${normalizedCustomType}`,
                        icon: 'store',
                        status: 'Active'
                    });
                } catch (error) {
                    // Si otro registro creó el mismo tipo simultáneamente, reutilizarlo
                    if (error.code === 11000) {
                        type = await CommerceType.findOne({
                            name: {
                                $regex: `^${normalizedCustomType.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`,
                                $options: 'i'
                            }
                        });
                    } else {
                        throw error;
                    }
                }
            }

            if (!type || type.status !== 'Active') {
                return res.status(400).json({
                    success: false,
                    message: 'No se pudo registrar el tipo de comercio personalizado.'
                });
            }

        } else {
            // Validar el identificador del tipo existente
            if (!commerceType || !mongoose.Types.ObjectId.isValid(commerceType)) {
                return res.status(400).json({
                    success: false,
                    message: 'Selecciona un tipo de comercio válido.'
                });
            }

            type = await CommerceType.findOne({
                _id: commerceType,
                status: 'Active'
            });

            if (!type) {
                return res.status(400).json({
                    success: false,
                    message: 'El tipo de comercio seleccionado no está disponible.'
                });
            }
        }

        // Comprobar si el correo ya está registrado
        const normalizedEmail = ownerEmail.trim().toLowerCase();

        const existingUser = await User.findOne({
            email: normalizedEmail
        });

        if (existingUser) {
            return res.status(409).json({
                success: false,
                message: 'Este correo electrónico ya está registrado.'
            });
        }

        // Crear la cuenta del propietario
        user = await User.create({
            name: ownerName.trim(),
            email: normalizedEmail,
            password: ownerPassword,
            phone: commercePhone.trim(),
            role: 'Commerce',
            status: 'Inactive',
            emailVerified: false
        });

        // Crear el comercio asociado al propietario
        await Commerce.create({
            owner: user._id,
            name: commerceName.trim(),
            description: commerceDescription || '',
            type: type._id,
            phone: commercePhone.trim(),
            email: commerceEmail
                ? commerceEmail.trim().toLowerCase()
                : normalizedEmail,
            address: {
                street: street.trim(),
                sector: sector ? sector.trim() : '',
                city: city.trim(),
                province: province.trim(),
                reference: reference ? reference.trim() : ''
            },
            status: 'Pending',
            isOpen: false
        });

        // Crear el token de verificación
        const verificationToken = generateToken();

        await VerificationToken.create({
            user: user._id,
            tokenHash: hashToken(verificationToken),
            type: 'EmailVerification',
            expiresAt: getExpirationDate(30)
        });

        // Preparar el enlace de verificación
        const appUrl = (
            process.env.APP_URL || 'http://localhost:3000'
        ).replace(/\/$/, '');

        const verificationUrl =
            `${appUrl}/api/auth/verify-email?token=${verificationToken}`;

        // Enviar el correo al propietario
        await sendEmail({
            to: user.email,
            subject: 'Verifica tu cuenta de PídeloYA',
            html: `
                <h2>¡Bienvenido a PídeloYA!</h2>
                <p>Tu cuenta de propietario y tu comercio han sido registrados.</p>
                <p>Para activar tu cuenta, verifica tu correo electrónico:</p>
                <a href="${verificationUrl}">Verificar mi correo</a>
                <p>El enlace vence en 30 minutos.</p>
                <p>Tu comercio permanecerá pendiente de aprobación.</p>
            `
        });

        return res.status(201).json({
            success: true,
            message: 'Registro realizado. Revisa tu correo para verificar tu cuenta. Tu comercio está pendiente de aprobación.'
        });

    } catch (error) {
        // Si el proceso falla, eliminar los registros creados
        if (user) {
            await Commerce.deleteMany({ owner: user._id });
            await VerificationToken.deleteMany({ user: user._id });
            await User.deleteOne({ _id: user._id });
        }

        next(error);
    }
};

module.exports = {
    registerCommerce
};
