const winston = require('winston');

const { combine, timestamp, errors, json, colorize, printf } = winston.format;

const isTest = process.env.NODE_ENV === 'test';
const isProduction = process.env.NODE_ENV === 'production';

/** Formato legível para o console em desenvolvimento: "hora nível: mensagem {metadados}". */
const prettyFormat = combine(
  colorize(),
  printf(({ timestamp: time, level, message, service: _service, stack, ...meta }) => {
    const details = Object.keys(meta).length > 0 ? ` ${JSON.stringify(meta)}` : '';
    return `${time} ${level}: ${message}${details}${stack ? `\n${stack}` : ''}`;
  }),
);

/**
 * Logger estruturado (Winston). Cada registro é um objeto JSON com timestamp, nível, mensagem
 * e metadados. Destinos: console (legível em dev, JSON em produção) e arquivos em ./logs
 * (error.log só com erros; combined.log com tudo). Nos testes (NODE_ENV=test) fica silencioso.
 *
 * @example
 * logger.info('Evento criado', { eventId: 4, title: 'Mutirão' });
 */
const logger = winston.createLogger({
  level: process.env.LOG_LEVEL || 'info',
  silent: isTest,
  format: combine(timestamp(), errors({ stack: true }), json()),
  defaultMeta: { service: 'voluntariado-api' },
  transports: [
    new winston.transports.Console({ format: isProduction ? json() : prettyFormat }),
    ...(isTest
      ? []
      : [
          new winston.transports.File({ filename: 'logs/error.log', level: 'error' }),
          new winston.transports.File({ filename: 'logs/combined.log' }),
        ]),
  ],
});

module.exports = logger;
