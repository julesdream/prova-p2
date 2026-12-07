jest.mock('../../../src/models/userModel', () => ({ findByEmail: jest.fn(), create: jest.fn() }));

const jwt = require('jsonwebtoken');
const userModel = require('../../../src/models/userModel');
const authService = require('../../../src/services/authService');
const { hashPassword } = require('../../../src/utils/password');

describe('services/authService', () => {
  beforeEach(() => jest.resetAllMocks());

  describe('login', () => {
    it('devolve um token JWT com payload { email, role }', async () => {
      const password = await hashPassword('123456');
      userModel.findByEmail.mockResolvedValue({
        id: 1,
        email: 'admin@ifrs.edu.br',
        password,
        role: 'admin',
      });

      const { token } = await authService.login('admin@ifrs.edu.br', '123456');
      const payload = jwt.verify(token, process.env.JWT_SECRET);

      expect(payload).toMatchObject({ email: 'admin@ifrs.edu.br', role: 'admin' });
      expect(payload.exp - payload.iat).toBe(3600);
    });

    it('rejeita senha errada com 401', async () => {
      const password = await hashPassword('123456');
      userModel.findByEmail.mockResolvedValue({ email: 'a@a.com', password, role: 'user' });

      await expect(authService.login('a@a.com', 'errada')).rejects.toMatchObject({ status: 401 });
    });

    it('rejeita usuário inexistente com 401 (mesma mensagem da senha errada)', async () => {
      userModel.findByEmail.mockResolvedValue(undefined);

      await expect(authService.login('x@x.com', '123456')).rejects.toMatchObject({
        status: 401,
        message: 'Credenciais inválidas',
      });
    });

    it('exige email e password (400) sem consultar o banco', async () => {
      await expect(authService.login('', '')).rejects.toMatchObject({ status: 400 });
      await expect(authService.login('a@a.com')).rejects.toMatchObject({ status: 400 });
      expect(userModel.findByEmail).not.toHaveBeenCalled();
    });
  });

  describe('register', () => {
    it('grava a senha com hash e a role "user"', async () => {
      userModel.findByEmail.mockResolvedValue(undefined);
      userModel.create.mockImplementation(async (data) => ({ id: 9, ...data }));

      await authService.register('novo@ifrs.edu.br', 'senha123');

      const saved = userModel.create.mock.calls[0][0];
      expect(saved.role).toBe('user');
      expect(saved.password).not.toBe('senha123');
      expect(saved.password).toContain(':');
    });

    it('valida e-mail e tamanho da senha (400)', async () => {
      await expect(authService.register('invalido', 'senha123')).rejects.toMatchObject({
        status: 400,
      });
      await expect(authService.register('a@a.com', '123')).rejects.toMatchObject({ status: 400 });
      expect(userModel.create).not.toHaveBeenCalled();
    });

    it('rejeita e-mail já cadastrado com 409', async () => {
      userModel.findByEmail.mockResolvedValue({ id: 1 });

      await expect(authService.register('a@a.com', 'senha123')).rejects.toMatchObject({
        status: 409,
      });
      expect(userModel.create).not.toHaveBeenCalled();
    });
  });
});
