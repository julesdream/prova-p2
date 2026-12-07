const HttpError = require('../../../src/utils/HttpError');

describe('utils/HttpError', () => {
  it('é um Error que carrega status HTTP e mensagem', () => {
    const error = new HttpError(404, 'Evento não encontrado');

    expect(error).toBeInstanceOf(Error);
    expect(error.status).toBe(404);
    expect(error.message).toBe('Evento não encontrado');
  });
});
