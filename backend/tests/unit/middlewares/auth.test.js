const jwt = require('jsonwebtoken');
const getThrown = require('../../helpers/getThrown');
const { signToken } = require('../../helpers/tokens');
const { authenticate, authorize } = require('../../../src/middlewares/auth');

const requestWith = (authorization) => ({ headers: authorization ? { authorization } : {} });

describe('middlewares/auth', () => {
  describe('authenticate', () => {
    it('rejeita requisição sem token (401)', () => {
      const next = jest.fn();

      expect(getThrown(() => authenticate(requestWith(), {}, next))).toMatchObject({ status: 401 });
      expect(next).not.toHaveBeenCalled();
    });

    it('rejeita token malformado (401)', () => {
      const error = getThrown(() => authenticate(requestWith('Bearer abc.def.ghi'), {}, jest.fn()));

      expect(error).toMatchObject({ status: 401 });
    });

    it('rejeita token assinado com outro segredo (401)', () => {
      const forged = jwt.sign({ email: 'a@a.com', role: 'admin' }, 'outro-segredo');

      const error = getThrown(() => authenticate(requestWith(`Bearer ${forged}`), {}, jest.fn()));

      expect(error).toMatchObject({ status: 401 });
    });

    it('rejeita token expirado (401)', () => {
      const expired = signToken({ email: 'a@a.com', role: 'user' }, { expiresIn: -10 });

      const error = getThrown(() => authenticate(requestWith(`Bearer ${expired}`), {}, jest.fn()));

      expect(error).toMatchObject({ status: 401 });
    });

    it('aceita token válido, preenche req.user e chama next()', () => {
      const token = signToken({ email: 'a@a.com', role: 'user' });
      const req = requestWith(`Bearer ${token}`);
      const next = jest.fn();

      authenticate(req, {}, next);

      expect(next).toHaveBeenCalledTimes(1);
      expect(req.user).toMatchObject({ email: 'a@a.com', role: 'user' });
    });
  });

  describe('authorize', () => {
    it('bloqueia usuário sem a role exigida (403)', () => {
      const next = jest.fn();

      const error = getThrown(() => authorize('admin')({ user: { role: 'user' } }, {}, next));

      expect(error).toMatchObject({ status: 403, message: 'Acesso negado' });
      expect(next).not.toHaveBeenCalled();
    });

    it('libera usuário com a role exigida', () => {
      const next = jest.fn();

      authorize('admin')({ user: { role: 'admin' } }, {}, next);

      expect(next).toHaveBeenCalledTimes(1);
    });
  });
});
