jest.mock('../../../src/services/dashboardService', () => ({ getSummary: jest.fn() }));

const dashboardService = require('../../../src/services/dashboardService');
const dashboardController = require('../../../src/controllers/dashboardController');
const mockResponse = require('../../helpers/mockResponse');

describe('controllers/dashboardController', () => {
  beforeEach(() => jest.resetAllMocks());

  it('show monta o resumo a partir do usuário autenticado (req.user)', async () => {
    const user = { email: 'admin@ifrs.edu.br', role: 'admin' };
    dashboardService.getSummary.mockResolvedValue({ totalEvents: 2 });
    const res = mockResponse();

    await dashboardController.show({ user }, res);

    expect(dashboardService.getSummary).toHaveBeenCalledWith(user);
    expect(res.json).toHaveBeenCalledWith({ totalEvents: 2 });
  });

  it('show propaga falhas do service', async () => {
    dashboardService.getSummary.mockRejectedValue(new Error('banco indisponível'));

    await expect(dashboardController.show({ user: {} }, mockResponse())).rejects.toThrow(
      'banco indisponível',
    );
  });
});
