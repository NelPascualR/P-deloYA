
require('dotenv').config();

const mongoose = require('mongoose');
const CommerceType = require('../models/CommerceType');

const commerceTypes = [
    {
        name: 'Restaurante',
        description: 'Restaurantes, comida rápida y establecimientos de alimentos',
        icon: 'restaurant',
        status: 'Active'
    },
    {
        name: 'Supermercado',
        description: 'Supermercados y tiendas de productos alimenticios',
        icon: 'shopping-cart',
        status: 'Active'
    },
    {
        name: 'Farmacia',
        description: 'Farmacias y establecimientos de productos de salud',
        icon: 'medical',
        status: 'Active'
    },
    {
        name: 'Tienda',
        description: 'Tiendas de productos variados',
        icon: 'store',
        status: 'Active'
    },
    {
        name: 'Repostería',
        description: 'Pastelerías, panaderías y reposterías',
        icon: 'cake',
        status: 'Active'
    }
];

const seedCommerceTypes = async () => {
    try {
        await mongoose.connect(process.env.MONGODB_URI);

        for (const type of commerceTypes) {
            await CommerceType.findOneAndUpdate(
                { name: type.name },
                { $set: type },
                { upsert: true, new: true, runValidators: true }
            );
        }

        console.log('Tipos de comercio registrados correctamente.');
        console.log(`Total procesado: ${commerceTypes.length}`);

    } catch (error) {
        console.error('Error al registrar los tipos:', error.message);
        process.exitCode = 1;
    } finally {
        await mongoose.disconnect();
    }
};

seedCommerceTypes();