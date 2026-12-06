// middlewares/authenticationMiddleware.js
const { verifyToken } = require('../services/authService');

function authenticationMiddleware(req, res, next) {
    const authorization = req.headers.authorization;
    const bearer = typeof authorization === 'string'
        ? /^Bearer +(\S+)$/i.exec(authorization)
        : null;

    if (!bearer) {
        const status = 401;
        const message = 'Token inválido';
        res.status(status).json({ status, message });
        return;
    }

    try {
        const verifyTokenResult = verifyToken(bearer[1]);

        if (verifyTokenResult instanceof Error) {
            const status = 401;
            const message = 'Token de autenticação não encontrado';
            res.status(status).json({ status, message });
            return;
        }
        next();
    } catch (err) {
        const status = 401;
        const message = 'Token revogado';
        res.status(status).json({ status, message });
    }
}

module.exports = authenticationMiddleware;
