jest.mock('../../../src/config/logger', () => ({
  error: jest.fn(),
  warn: jest.fn(),
  info: jest.fn(),
  log: jest.fn(),
}));

const logger = require('../../../src/config/logger');
const HttpError = require('../../../src/utils/HttpError');
const { errorHandler, toHttpResponse, notFound } = require('../../../src/middlewares/errorHandler');

const mockResponse = () => {
  const res = {};
  res.status = jest.fn().mockReturnValue(res);
  res.json = jest.fn().mockReturnValue(res);
  return res;
};

const req = { method: 'GET', originalUrl: '/events' };

describe('middlewares/errorHandler', () => {
  beforeEach(() => jest.clearAllMocks());

  describe('toHttpResponse', () => {
    it('mantém status e mensagem de um HttpError', () => {
      expect(toHttpResponse(new HttpError(404, 'Evento não encontrado'))).toEqual({
        status: 404,
        message: 'Evento não encontrado',
      });
    });

    it('traduz os erros conhecidos do Prisma', () => {
      expect(toHttpResponse({ code: 'P2002' }).status).toBe(409);
      expect(toHttpResponse({ code: 'P2003' }).status).toBe(409);
      expect(toHttpResponse({ code: 'P2025' }).status).toBe(404);
    });

    it('traduz JSON inválido no corpo da requisição para 400', () => {
      expect(toHttpResponse({ type: 'entity.parse.failed' })).toEqual({
        status: 400,
        message: 'JSON inválido no corpo da requisição',
      });
    });

    it('esconde detalhes de erros inesperados (500)', () => {
      expect(toHttpResponse(new Error('senha do banco: 1234'))).toEqual({
        status: 500,
        message: 'Erro interno do servidor',
      });
    });
  });

  describe('errorHandler', () => {
    it('responde com o status e a mensagem em JSON', () => {
      const res = mockResponse();

      errorHandler(new HttpError(403, 'Acesso negado'), req, res, jest.fn());

      expect(res.status).toHaveBeenCalledWith(403);
      expect(res.json).toHaveBeenCalledWith({ message: 'Acesso negado' });
    });

    it('registra erros inesperados (500) no log, com a stack', () => {
      const res = mockResponse();

      errorHandler(new Error('falha no banco'), req, res, jest.fn());

      expect(res.status).toHaveBeenCalledWith(500);
      expect(logger.error).toHaveBeenCalledWith(
        'Erro inesperado',
        expect.objectContaining({ error: 'falha no banco', url: '/events' }),
      );
    });

    it('não gera log de erro para erros de cliente (4xx)', () => {
      errorHandler(new HttpError(400, 'id inválido'), req, mockResponse(), jest.fn());

      expect(logger.error).not.toHaveBeenCalled();
    });
  });

  describe('notFound', () => {
    it('responde 404 com a rota pedida', () => {
      const res = mockResponse();

      notFound({ method: 'GET', originalUrl: '/nada' }, res);

      expect(res.status).toHaveBeenCalledWith(404);
      expect(res.json).toHaveBeenCalledWith({ message: 'Rota GET /nada não encontrada' });
    });
  });
});
