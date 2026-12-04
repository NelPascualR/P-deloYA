
require('dotenv').config();

const readline = require('readline');
const mongoose = require('mongoose');

const connectDB = require('../config/database');
const User = require('../models/User');
const DeliveryProfile = require('../models/DeliveryProfile');

const { USER_ROLES, USER_STATUS } = require('../utils/constants');

const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout
});

function ask(question) {
    return new Promise(resolve => {
        rl.question(question, answer => {
            resolve(answer.trim());
        });
    });
}

async function createDelivery() {
    let deliveryUser = null;

    try {
        await connectDB();

        console.log('\n=== CREAR REPARTIDOR DE PÍDELOYA ===\n');

        const name = await ask('Nombre del repartidor: ');
        const email = (await ask('Correo electrónico: ')).toLowerCase();
        const phone = await ask('Teléfono: ');

        if (!name || !email) {
            throw new Error('El nombre y el correo son obligatorios.');
        }

        if (await User.findOne({ email })) {
            throw new Error('Ya existe un usuario con ese correo.');
        }

        const password = await ask('Contraseña (mínimo 8 caracteres): ');

        if (password.length < 8) {
            throw new Error('La contraseña debe tener al menos 8 caracteres.');
        }

        const confirmation = await ask('Confirma la contraseña: ');

        if (password !== confirmation) {
            throw new Error('Las contraseñas no coinciden.');
        }

        console.log('\nTipo de vehículo:');
        console.log('1. Motocicleta');
        console.log('2. Bicicleta');
        console.log('3. Automóvil');
        console.log('4. Otro');

        const vehicleOption = await ask('Selecciona una opción (1-4): ');

        const vehicles = {
            '1': 'Motorcycle',
            '2': 'Bicycle',
            '3': 'Car',
            '4': 'Other'
        };

        if (!vehicles[vehicleOption]) {
            throw new Error('Selecciona un tipo de vehículo válido.');
        }

        const vehicleDescription = await ask(
            'Descripción del vehículo (opcional): '
        );

        deliveryUser = new User({
            name,
            email,
            password,
            phone,
            role: USER_ROLES.DELIVERY,
            status: USER_STATUS.ACTIVE,
            emailVerified: true
        });

        await deliveryUser.save();

        await DeliveryProfile.create({
            user: deliveryUser._id,
            isAvailable: false,
            vehicleType: vehicles[vehicleOption],
            vehicleDescription
        });

        console.log('\nREPARTIDOR CREADO CORRECTAMENTE');
        console.log('Nombre:', deliveryUser.name);
        console.log('Correo:', deliveryUser.email);
        console.log('Rol:', deliveryUser.role);
        console.log('Estado:', deliveryUser.status);
        console.log('Vehículo:', vehicles[vehicleOption]);
        console.log('Disponibilidad: No disponible');

    } catch (error) {
        if (deliveryUser?._id) {
            await User.deleteOne({ _id: deliveryUser._id });
        }

        console.error('\nERROR:', error.message);
        process.exitCode = 1;

    } finally {
        rl.close();
        await mongoose.disconnect();
    }
}

createDelivery();
