const getThrown = require('../../helpers/getThrown');
const { parseId, isValidEmail, isValidDate, cleanText } = require('../../../src/utils/validators');

describe('utils/validators', () => {
  describe('parseId', () => {
    it('converte inteiros positivos', () => {
      expect(parseId('7')).toBe(7);
      expect(parseId(3)).toBe(3);
    });

    it('rejeita valores inválidos com HttpError 400', () => {
      for (const value of ['abc', '0', '-1', '1.5', undefined, null]) {
        expect(getThrown(() => parseId(value))).toMatchObject({
          status: 400,
          message: 'id inválido',
        });
      }
    });
  });

  describe('isValidEmail', () => {
    it('aceita e-mails bem formados', () => {
      expect(isValidEmail('ana@email.com')).toBe(true);
    });

    it('rejeita e-mails malformados ou que não são texto', () => {
      expect(isValidEmail('ana@email')).toBe(false);
      expect(isValidEmail('ana email@x.com')).toBe(false);
      expect(isValidEmail(undefined)).toBe(false);
    });
  });

  describe('isValidDate', () => {
    it('aceita datas reais no formato AAAA-MM-DD', () => {
      expect(isValidDate('2026-12-15')).toBe(true);
      expect(isValidDate('2028-02-29')).toBe(true);
    });

    it('rejeita datas inexistentes, em outro formato ou que não são texto', () => {
      expect(isValidDate('2026-02-30')).toBe(false);
      expect(isValidDate('2026-13-40')).toBe(false);
      expect(isValidDate('15/12/2026')).toBe(false);
      expect(isValidDate(20261215)).toBe(false);
    });
  });

  describe('cleanText', () => {
    it('remove espaços das pontas', () => {
      expect(cleanText('  oi  ')).toBe('oi');
    });

    it('devolve string vazia para valores que não são texto', () => {
      expect(cleanText(undefined)).toBe('');
      expect(cleanText(42)).toBe('');
    });
  });
});
