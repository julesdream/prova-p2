/**
 * Teste de ponta a ponta (Selenium WebDriver + Chrome) da funcionalidade de Login.
 *
 * Pré-requisitos (ver README): MySQL com o seed aplicado, back-end em http://localhost:3000,
 * front-end em http://localhost:5173 e o Google Chrome instalado. O Selenium Manager baixa o
 * chromedriver automaticamente na primeira execução.
 *
 * Variáveis opcionais: FRONTEND_URL (padrão http://localhost:5173) e HEADED=true para ver o navegador.
 */
const { Builder, By, until } = require('selenium-webdriver');
const chrome = require('selenium-webdriver/chrome');

const FRONTEND_URL = process.env.FRONTEND_URL || 'http://localhost:5173';
const WAIT_MS = 10000;

const ADMIN = { email: 'admin@ifrs.edu.br', password: '123456' };

let driver;

/** Abre a tela de login com a sessão limpa (sem token no localStorage). */
async function openLoginPage() {
  await driver.get(`${FRONTEND_URL}/login`);
  await driver.executeScript('window.localStorage.clear();');
  await driver.get(`${FRONTEND_URL}/login`);
  await driver.wait(until.elementLocated(By.name('email')), WAIT_MS);
}

/** Preenche e envia o formulário de login. */
async function submitLogin({ email, password }) {
  await driver.findElement(By.name('email')).sendKeys(email);
  await driver.findElement(By.name('password')).sendKeys(password);
  await driver.findElement(By.css('button[type="submit"]')).click();
}

beforeAll(async () => {
  const options = new chrome.Options();
  options.addArguments('--window-size=1280,800', '--no-sandbox', '--disable-dev-shm-usage');
  if (process.env.HEADED !== 'true') options.addArguments('--headless=new');

  driver = await new Builder().forBrowser('chrome').setChromeOptions(options).build();
});

afterAll(async () => {
  if (driver) await driver.quit();
});

beforeEach(openLoginPage);

describe('E2E: login no sistema', () => {
  it('login válido leva ao dashboard e guarda o token JWT', async () => {
    await submitLogin(ADMIN);

    await driver.wait(until.urlIs(`${FRONTEND_URL}/`), WAIT_MS);
    const heading = await driver.wait(until.elementLocated(By.css('h1')), WAIT_MS);
    await driver.wait(until.elementTextContains(heading, `Bem-vindo, ${ADMIN.email}`), WAIT_MS);

    const token = await driver.executeScript('return window.localStorage.getItem("token");');
    expect(token).toBeTruthy();
    expect(token.split('.')).toHaveLength(3);
  });

  it('senha incorreta mostra mensagem de erro e permanece na tela de login', async () => {
    await submitLogin({ email: ADMIN.email, password: 'senha-errada' });

    const alert = await driver.wait(until.elementLocated(By.css('.alert')), WAIT_MS);
    await driver.wait(until.elementTextContains(alert, 'Credenciais inválidas'), WAIT_MS);

    expect(await driver.getCurrentUrl()).toBe(`${FRONTEND_URL}/login`);
    const token = await driver.executeScript('return window.localStorage.getItem("token");');
    expect(token).toBeNull();
  });

  it('rota protegida redireciona para o login quando não há sessão', async () => {
    await driver.get(`${FRONTEND_URL}/events`);

    await driver.wait(until.urlIs(`${FRONTEND_URL}/login`), WAIT_MS);
    expect(await driver.getCurrentUrl()).toBe(`${FRONTEND_URL}/login`);
  });

  it('logout encerra a sessão e volta para o login', async () => {
    await submitLogin(ADMIN);
    await driver.wait(until.urlIs(`${FRONTEND_URL}/`), WAIT_MS);

    const logoutButton = await driver.wait(
      until.elementLocated(By.xpath('//button[normalize-space()="Sair"]')),
      WAIT_MS,
    );
    await logoutButton.click();

    await driver.wait(until.urlIs(`${FRONTEND_URL}/login`), WAIT_MS);
    const token = await driver.executeScript('return window.localStorage.getItem("token");');
    expect(token).toBeNull();
  });
});
