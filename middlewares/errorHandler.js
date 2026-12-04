
const notFound = (req, res, next) => {
    const error = new Error(
        `No se encontró la ruta: ${req.originalUrl}`
    );

    error.statusCode = 404;

    next(error);
};

const errorHandler = (error, req, res, next) => {
    const statusCode = error.statusCode || 500;

    console.error('Error en la aplicación:', error.message);

    res.status(statusCode).json({
        success: false,
        message: statusCode === 500
            ? 'Ha ocurrido un error interno en el servidor'
            : error.message,
        ...(process.env.NODE_ENV === 'development' && {
            details: error.message
        })
    });
};

module.exports = {
    notFound,
    errorHandler
};
