/**
 * Executa a função e devolve o erro lançado (ou undefined se nada foi lançado).
 * Facilita checar status/mensagem de HttpError com toMatchObject.
 * @param {Function} fn
 * @returns {Error|undefined}
 */
module.exports = function getThrown(fn) {
  try {
    fn();
  } catch (error) {
    return error;
  }
  return undefined;
};
