jest.mock('../../../src/config/logger', () => ({ log: jest.fn() }));

const { EventEmitter } = require('node:events');
const logger = require('../../../src/config/logger');
const { requestLogger, levelForStatus } = require('../../../src/middlewares/requestLogger');

const makeResponse = (statusCode) => Object.assign(new EventEmitter(), { statusCode });

describe('middlewares/requestLogger', () => {
  beforeEach(() => jest.clearAllMocks());

  describe('levelForStatus', () => {
    it('usa info para 2xx/3xx, warn para 4xx e error para 5xx', () => {
      expect(levelForStatus(200)).toBe('info');
      expect(levelForStatus(302)).toBe('info');
      expect(levelForStatus(404)).toBe('warn');
      expect(levelForStatus(500)).toBe('error');
    });
  });

  describe('requestLogger', () => {
    it('chama next() e só registra o log quando a resposta termina', () => {
      const res = makeResponse(200);
      const next = jest.fn();

      requestLogger({ method: 'GET', originalUrl: '/events' }, res, next);

      expect(next).toHaveBeenCalledTimes(1);
      expect(logger.log).not.toHaveBeenCalled();

      res.emit('finish');

      expect(logger.log).toHaveBeenCalledTimes(1);
    });

    it('registra método, URL, status, duração e usuário autenticado', () => {
      const res = makeResponse(201);
      const req = { method: 'POST', originalUrl: '/events', user: { email: 'admin@ifrs.edu.br' } };

      requestLogger(req, res, jest.fn());
      res.emit('finish');

      expect(logger.log).toHaveBeenCalledWith(
        'info',
        'HTTP request',
        expect.objectContaining({
          method: 'POST',
          url: '/events',
          status: 201,
          user: 'admin@ifrs.edu.br',
          durationMs: expect.any(Number),
        }),
      );
    });

    it('usa o nível warn para respostas 4xx', () => {
      const res = makeResponse(401);

      requestLogger({ method: 'GET', originalUrl: '/dashboard' }, res, jest.fn());
      res.emit('finish');

      expect(logger.log).toHaveBeenCalledWith('warn', 'HTTP request', expect.anything());
    });
  });
});
