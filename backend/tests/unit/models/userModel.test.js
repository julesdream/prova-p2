jest.mock('../../../src/config/prisma', () => require('../../helpers/prismaMock'));

const prisma = require('../../../src/config/prisma');
const userModel = require('../../../src/models/userModel');

describe('models/userModel', () => {
  beforeEach(() => jest.resetAllMocks());

  it('findByEmail busca pelo e-mail e devolve o usuário', async () => {
    const user = { id: 1, email: 'admin@ifrs.edu.br', password: 'salt:hash', role: 'admin' };
    prisma.user.findUnique.mockResolvedValue(user);

    expect(await userModel.findByEmail('admin@ifrs.edu.br')).toEqual(user);
    expect(prisma.user.findUnique).toHaveBeenCalledWith({ where: { email: 'admin@ifrs.edu.br' } });
  });

  it('findByEmail devolve undefined quando não existe', async () => {
    prisma.user.findUnique.mockResolvedValue(null);

    expect(await userModel.findByEmail('x@x.com')).toBeUndefined();
  });

  it('create usa a role "user" por padrão e nunca devolve a senha', async () => {
    prisma.user.create.mockResolvedValue({ id: 3, email: 'novo@ifrs.edu.br', role: 'user' });

    const created = await userModel.create({ email: 'novo@ifrs.edu.br', password: 'salt:hash' });

    expect(prisma.user.create).toHaveBeenCalledWith({
      data: { email: 'novo@ifrs.edu.br', password: 'salt:hash', role: 'user' },
      select: { id: true, email: true, role: true },
    });
    expect(created).not.toHaveProperty('password');
  });
});
