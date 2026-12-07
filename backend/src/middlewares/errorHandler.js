const logger = require('../config/logger');

/** Erros conhecidos do Prisma (https://www.prisma.io/docs/orm/reference/error-reference). */
const PRISMA_ERRORS = {
  P2002: { status: 409, message: 'Registro já existe' },
  P2003: { status: 409, message: 'Operação viola um relacionamento existente' },
  P2025: { status: 404, message: 'Registro não encontrado' },
};

/**
 * Converte qualquer erro em { status, message } para a resposta HTTP.
 * @param {Error & {code?: string, type?: string, status?: number}} err
 * @returns {{status: number, message: string}}
 */
function toHttpResponse(err) {
  if (PRISMA_ERRORS[err.code]) return PRISMA_ERRORS[err.code];
  if (err.type === 'entity.parse.failed') {
    return { status: 400, message: 'JSON inválido no corpo da requisição' };
  }
  if (err.status && err.status < 500) return { status: err.status, message: err.message };
  return { status: 500, message: 'Erro interno do servidor' };
}

/**
 * Middleware global de erros: transforma qualquer erro em resposta JSON.
 * Erros inesperados (500) são registrados com a stack no log; os demais já aparecem
 * no log de requisições.
 * @param {Error} err
 * @param {import('express').Request} req
 * @param {import('express').Response} res
 * @param {import('express').NextFunction} _next
 */
function errorHandler(err, req, res, _next) {
  const { status, message } = toHttpResponse(err);

  if (status === 500) {
    logger.error('Erro inesperado', {
      error: err.message,
      stack: err.stack,
      method: req.method,
      url: req.originalUrl,
    });
  }
  res.status(status).json({ message });
}

/**
 * Responde 404 em JSON para rotas que não existem.
 * @param {import('express').Request} req
 * @param {import('express').Response} res
 */
function notFound(req, res) {
  res.status(404).json({ message: `Rota ${req.method} ${req.originalUrl} não encontrada` });
}

module.exports = { errorHandler, toHttpResponse, notFound };
