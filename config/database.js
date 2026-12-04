
const mongoose = require('mongoose');

const connectDB = async () => {
    try {
        await mongoose.connect(process.env.MONGODB_URI);

        console.log('====================================');
        console.log(' MongoDB conectado correctamente');
        console.log(' Base de datos: PideloYA');
        console.log('====================================');

    } catch (error) {
        console.error('Error al conectar con MongoDB:');
        console.error(error.message);

        process.exit(1);
    }
};

module.exports = connectDB;
