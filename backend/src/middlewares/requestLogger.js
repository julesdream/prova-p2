const logger = require('../config/logger');

const SERVER_ERROR = 500;
const CLIENT_ERROR = 400;

/**
 * Define o nível do log conforme o status HTTP: 5xx = error, 4xx = warn, demais = info.
 * @param {number} status
 * @returns {'error'|'warn'|'info'}
 */
function levelForStatus(status) {
  if (status >= SERVER_ERROR) return 'error';
  if (status >= CLIENT_ERROR) return 'warn';
  return 'info';
}

/**
 * Registra uma linha estruturada para cada requisição, quando a resposta termina:
 * método, URL, status, duração em ms e e-mail do usuário autenticado (se houver).
 * @param {import('express').Request} req
 * @param {import('express').Response} res
 * @param {import('express').NextFunction} next
 */
function requestLogger(req, res, next) {
  const startedAt = process.hrtime.bigint();

  res.on('finish', () => {
    const durationMs = Number(process.hrtime.bigint() - startedAt) / 1e6;
    logger.log(levelForStatus(res.statusCode), 'HTTP request', {
      method: req.method,
      url: req.originalUrl,
      status: res.statusCode,
      durationMs: Math.round(durationMs * 100) / 100,
      user: req.user?.email,
    });
  });

  next();
}

module.exports = { requestLogger, levelForStatus };
