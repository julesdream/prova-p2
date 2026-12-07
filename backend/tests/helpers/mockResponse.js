/** Resposta do Express simulada: status/json/send encadeáveis e verificáveis. */
module.exports = function mockResponse() {
  const res = {};
  res.status = jest.fn().mockReturnValue(res);
  res.json = jest.fn().mockReturnValue(res);
  res.send = jest.fn().mockReturnValue(res);
  return res;
};
