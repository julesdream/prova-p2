jest.mock('../../../src/services/eventService', () => ({ list: jest.fn() }));
jest.mock('../../../src/services/volunteerService', () => ({ list: jest.fn() }));

const eventService = require('../../../src/services/eventService');
const volunteerService = require('../../../src/services/volunteerService');
const dashboardService = require('../../../src/services/dashboardService');

describe('services/dashboardService', () => {
  beforeEach(() => jest.resetAllMocks());

  it('monta o resumo com mensagem de boas-vindas, role e totais', async () => {
    eventService.list.mockResolvedValue([{ id: 1 }, { id: 2 }]);
    volunteerService.list.mockResolvedValue([{ id: 1 }, { id: 2 }, { id: 3 }]);

    const summary = await dashboardService.getSummary({
      email: 'admin@ifrs.edu.br',
      role: 'admin',
    });

    expect(summary).toEqual({
      message: 'Bem-vindo, admin@ifrs.edu.br',
      role: 'admin',
      totalEvents: 2,
      totalVolunteers: 3,
    });
  });

  it('funciona com listas vazias', async () => {
    eventService.list.mockResolvedValue([]);
    volunteerService.list.mockResolvedValue([]);

    const summary = await dashboardService.getSummary({ email: 'user@ifrs.edu.br', role: 'user' });

    expect(summary.totalEvents).toBe(0);
    expect(summary.totalVolunteers).toBe(0);
  });

  it('propaga o erro quando uma das consultas falha', async () => {
    eventService.list.mockRejectedValue(new Error('banco indisponível'));
    volunteerService.list.mockResolvedValue([]);

    await expect(dashboardService.getSummary({ email: 'a@a.com', role: 'user' })).rejects.toThrow(
      'banco indisponível',
    );
  });
});
