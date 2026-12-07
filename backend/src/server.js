require('dotenv').config();
const app = require('./app');
const logger = require('./config/logger');

if (!process.env.JWT_SECRET) {
  logger.error('Defina JWT_SECRET no arquivo .env antes de iniciar a API.');
  process.exit(1);
}

const port = process.env.PORT || 3000;

app.listen(port, () => {
  logger.info(`API rodando em http://localhost:${port} (documentação em /docs)`, { port });
});
