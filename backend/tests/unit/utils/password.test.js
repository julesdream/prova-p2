const { hashPassword, verifyPassword } = require('../../../src/utils/password');

describe('utils/password', () => {
  it('gera hash no formato "salt:hash" sem conter a senha em texto puro', async () => {
    const hash = await hashPassword('minha-senha-secreta');

    expect(hash).toMatch(/^[0-9a-f]+:[0-9a-f]+$/);
    expect(hash).not.toContain('minha-senha-secreta');
  });

  it('a mesma senha gera hashes diferentes (salt aleatório)', async () => {
    const first = await hashPassword('minha-senha-secreta');
    const second = await hashPassword('minha-senha-secreta');

    expect(first).not.toBe(second);
  });

  it('verifyPassword aceita a senha correta', async () => {
    const hash = await hashPassword('minha-senha-secreta');

    expect(await verifyPassword('minha-senha-secreta', hash)).toBe(true);
  });

  it('verifyPassword rejeita senha errada', async () => {
    const hash = await hashPassword('minha-senha-secreta');

    expect(await verifyPassword('outra-senha', hash)).toBe(false);
  });

  it('verifyPassword rejeita valores armazenados malformados', async () => {
    expect(await verifyPassword('123456', '123456')).toBe(false);
    expect(await verifyPassword('123456', '')).toBe(false);
    expect(await verifyPassword('123456', undefined)).toBe(false);
  });
});
