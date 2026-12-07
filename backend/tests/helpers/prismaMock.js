/**
 * Substituto do cliente Prisma para os testes: cada método é um jest.fn(), então nenhum teste
 * (unitário ou de integração) precisa de MySQL. Uso:
 *   jest.mock('../../src/config/prisma', () => require('../helpers/prismaMock'));
 */
module.exports = {
  user: { findUnique: jest.fn(), create: jest.fn() },
  event: {
    findMany: jest.fn(),
    findUnique: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
    deleteMany: jest.fn(),
  },
  volunteer: {
    findMany: jest.fn(),
    findUnique: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
    deleteMany: jest.fn(),
  },
  eventVolunteer: { create: jest.fn(), deleteMany: jest.fn() },
};
