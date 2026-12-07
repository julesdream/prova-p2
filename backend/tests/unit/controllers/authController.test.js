jest.mock('../../../src/services/authService', () => ({ login: jest.fn(), register: jest.fn() }));

const authService = require('../../../src/services/authService');
const authController = require('../../../src/controllers/authController');
const mockResponse = require('../../helpers/mockResponse');

describe('controllers/authController', () => {
  beforeEach(() => jest.resetAllMocks());

  it('login repassa email e password ao service e responde com o token', async () => {
    authService.login.mockResolvedValue({ token: 'jwt-falso' });
    const res = mockResponse();

    await authController.login({ body: { email: 'a@a.com', password: '123456' } }, res);

    expect(authService.login).toHaveBeenCalledWith('a@a.com', '123456');
    expect(res.json).toHaveBeenCalledWith({ token: 'jwt-falso' });
  });

  it('login propaga o erro do service (será tratado pelo errorHandler)', async () => {
    authService.login.mockRejectedValue(
      Object.assign(new Error('Credenciais inválidas'), { status: 401 }),
    );

    await expect(
      authController.login({ body: { email: 'a@a.com', password: 'x' } }, mockResponse()),
    ).rejects.toMatchObject({ status: 401 });
  });

  it('register responde 201 com o usuário criado', async () => {
    authService.register.mockResolvedValue({ id: 3, email: 'n@n.com', role: 'user' });
    const res = mockResponse();

    await authController.register({ body: { email: 'n@n.com', password: 'senha123' } }, res);

    expect(authService.register).toHaveBeenCalledWith('n@n.com', 'senha123');
    expect(res.status).toHaveBeenCalledWith(201);
    expect(res.json).toHaveBeenCalledWith({ id: 3, email: 'n@n.com', role: 'user' });
  });
});
