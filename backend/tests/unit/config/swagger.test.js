const spec = require('../../../src/config/swagger');

describe('config/swagger', () => {
  it('é uma especificação OpenAPI 3', () => {
    expect(spec.openapi).toBe('3.0.0');
    expect(spec.info.title).toBeDefined();
  });

  it('documenta as rotas exigidas: GET /events, POST /events e POST /auth/login', () => {
    expect(spec.paths['/events']).toHaveProperty('get');
    expect(spec.paths['/events']).toHaveProperty('post');
    expect(spec.paths['/auth/login']).toHaveProperty('post');
  });

  it('declara o esquema de segurança Bearer JWT', () => {
    expect(spec.components.securitySchemes.bearerAuth).toMatchObject({
      type: 'http',
      scheme: 'bearer',
      bearerFormat: 'JWT',
    });
  });
});
