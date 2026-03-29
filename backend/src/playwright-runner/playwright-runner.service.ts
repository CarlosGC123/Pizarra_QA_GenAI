import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { chromium, Browser, BrowserContext, Page } from 'playwright';
import { ActionResult, ActionType, ParsedAction } from '../shared/types';

/**
 * PlaywrightRunnerService
 *
 * Responsabilidades:
 *  1. Gestionar el ciclo de vida del browser Chromium headless.
 *  2. Ejecutar acciones estructuradas (ParsedAction) sobre el SUT.
 *  3. Tomar screenshots en cada paso.
 *  4. Retornar resultados tipados (ActionResult).
 */
@Injectable()
export class PlaywrightRunnerService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(PlaywrightRunnerService.name);
  private browser: Browser;
  private context: BrowserContext;
  private page: Page;

  async onModuleInit(): Promise<void> {
    await this.initBrowser();
  }

  async onModuleDestroy(): Promise<void> {
    await this.closeBrowser();
  }

  // ──────────────────────────────────────────────
  // Gestión del browser
  // ──────────────────────────────────────────────

  async initBrowser(headless = true): Promise<void> {
    this.logger.log(`Iniciando Chromium (headless=${headless})...`);
    this.browser = await chromium.launch({ headless });
    this.context = await this.browser.newContext({
      viewport: { width: 1280, height: 800 },
      locale: 'es-ES',
    });
    this.page = await this.context.newPage();
    this.logger.log('Browser inicializado correctamente.');
  }

  async closeBrowser(): Promise<void> {
    if (this.browser) {
      await this.browser.close();
      this.logger.log('Browser cerrado.');
    }
  }

  // ──────────────────────────────────────────────
  // Ejecutor principal de acciones
  // ──────────────────────────────────────────────

  async executeAction(action: ParsedAction): Promise<ActionResult> {
    const startTime = Date.now();
    let result: ActionResult;

    this.logger.log(`Ejecutando acción: ${action.type} — ${action.description}`);

    try {
      result = await this.dispatchAction(action);
    } catch (error) {
      this.logger.error(`Error ejecutando acción ${action.type}: ${error.message}`);
      result = {
        success: false,
        action,
        errorMessage: error.message,
        executionTimeMs: Date.now() - startTime,
      };
    }

    // Siempre adjuntamos un screenshot al resultado
    try {
      const screenshotBuffer = await this.page.screenshot({ fullPage: false });
      result.screenshot = screenshotBuffer.toString('base64');
    } catch {
      // Si el screenshot falla no bloqueamos el flujo
    }

    result.executionTimeMs = Date.now() - startTime;
    return result;
  }

  // ──────────────────────────────────────────────
  // Dispatch de cada tipo de acción
  // ──────────────────────────────────────────────

  private async dispatchAction(action: ParsedAction): Promise<ActionResult> {
    switch (action.type) {
      // ── Navegación ──────────────────────────────
      case ActionType.NAVIGATE:
        return this.actionNavigate(action);
      case ActionType.GO_BACK:
        return this.actionGoBack(action);
      case ActionType.RELOAD:
        return this.actionReload(action);

      // ── Interacción ─────────────────────────────
      case ActionType.CLICK:
        return this.actionClick(action);
      case ActionType.FILL:
        return this.actionFill(action);
      case ActionType.SELECT:
        return this.actionSelect(action);
      case ActionType.CLEAR:
        return this.actionClear(action);
      case ActionType.PRESS_KEY:
        return this.actionPressKey(action);

      // ── Aserciones ──────────────────────────────
      case ActionType.ASSERT_TEXT:
        return this.actionAssertText(action);
      case ActionType.ASSERT_VISIBLE:
        return this.actionAssertVisible(action);
      case ActionType.ASSERT_HIDDEN:
        return this.actionAssertHidden(action);
      case ActionType.ASSERT_ENABLED:
        return this.actionAssertEnabled(action);
      case ActionType.ASSERT_DISABLED:
        return this.actionAssertDisabled(action);
      case ActionType.ASSERT_VALUE:
        return this.actionAssertValue(action);
      case ActionType.ASSERT_URL:
        return this.actionAssertUrl(action);
      case ActionType.ASSERT_TITLE:
        return this.actionAssertTitle(action);
      case ActionType.ASSERT_COUNT:
        return this.actionAssertCount(action);
      case ActionType.ASSERT_ATTRIBUTE:
        return this.actionAssertAttribute(action);

      // ── Captura / Lectura ────────────────────────
      case ActionType.SCREENSHOT:
        return this.actionScreenshot(action);
      case ActionType.GET_TEXT:
        return this.actionGetText(action);

      // ── Control ─────────────────────────────────
      case ActionType.WAIT:
        return this.actionWait(action);
      case ActionType.SCROLL:
        return this.actionScroll(action);
      case ActionType.HOVER:
        return this.actionHover(action);

      default:
        return {
          success: false,
          action,
          errorMessage: `Tipo de acción desconocido: ${action.type}`,
          executionTimeMs: 0,
        };
    }
  }

  // ──────────────────────────────────────────────
  // Implementación de acciones individuales
  // ──────────────────────────────────────────────

  private async actionNavigate(action: ParsedAction): Promise<ActionResult> {
    const url = action.url || action.value;
    await this.page.goto(url, { waitUntil: 'domcontentloaded', timeout: 30000 });
    return { success: true, action, executionTimeMs: 0 };
  }

  private async actionGoBack(action: ParsedAction): Promise<ActionResult> {
    await this.page.goBack({ waitUntil: 'domcontentloaded' });
    return { success: true, action, executionTimeMs: 0 };
  }

  private async actionReload(action: ParsedAction): Promise<ActionResult> {
    await this.page.reload({ waitUntil: 'domcontentloaded' });
    return { success: true, action, executionTimeMs: 0 };
  }

  private async actionClick(action: ParsedAction): Promise<ActionResult> {
    await this.page.locator(action.selector).first().click({ timeout: 10000 });
    await this.page.waitForTimeout(500);
    return { success: true, action, executionTimeMs: 0 };
  }

  private async actionFill(action: ParsedAction): Promise<ActionResult> {
    await this.page.locator(action.selector).first().fill(action.value || '', { timeout: 10000 });
    return { success: true, action, executionTimeMs: 0 };
  }

  private async actionSelect(action: ParsedAction): Promise<ActionResult> {
    await this.page.locator(action.selector).first().selectOption(action.value, { timeout: 10000 });
    return { success: true, action, executionTimeMs: 0 };
  }

  private async actionClear(action: ParsedAction): Promise<ActionResult> {
    await this.page.locator(action.selector).first().clear({ timeout: 10000 });
    return { success: true, action, executionTimeMs: 0 };
  }

  private async actionPressKey(action: ParsedAction): Promise<ActionResult> {
    await this.page.keyboard.press(action.value || 'Enter');
    return { success: true, action, executionTimeMs: 0 };
  }

  private async actionAssertText(action: ParsedAction): Promise<ActionResult> {
    const locator = this.page.locator(action.selector).first();
    await locator.waitFor({ state: 'visible', timeout: 10000 });
    const actualText = (await locator.textContent() || '').trim();
    const expected = (action.expectedText || '').trim();
    const assertionPassed = actualText.toLowerCase().includes(expected.toLowerCase());
    return {
      success: assertionPassed,
      action,
      elementText: actualText,
      assertionPassed,
      errorMessage: assertionPassed
        ? undefined
        : `Texto esperado: "${expected}" | Texto real: "${actualText}"`,
      executionTimeMs: 0,
    };
  }

  private async actionAssertVisible(action: ParsedAction): Promise<ActionResult> {
    const locator = this.page.locator(action.selector).first();
    await locator.waitFor({ state: 'visible', timeout: 10000 });
    const isVisible = await locator.isVisible();
    return {
      success: isVisible,
      action,
      assertionPassed: isVisible,
      errorMessage: isVisible ? undefined : `El elemento "${action.selector}" no es visible.`,
      executionTimeMs: 0,
    };
  }

  private async actionAssertHidden(action: ParsedAction): Promise<ActionResult> {
    const locator = this.page.locator(action.selector).first();
    const isHidden = await locator.isHidden();
    return {
      success: isHidden,
      action,
      assertionPassed: isHidden,
      errorMessage: isHidden ? undefined : `El elemento "${action.selector}" está visible (se esperaba oculto).`,
      executionTimeMs: 0,
    };
  }

  private async actionAssertEnabled(action: ParsedAction): Promise<ActionResult> {
    const isEnabled = await this.page.locator(action.selector).first().isEnabled({ timeout: 10000 });
    return {
      success: isEnabled,
      action,
      assertionPassed: isEnabled,
      errorMessage: isEnabled ? undefined : `El elemento "${action.selector}" está deshabilitado.`,
      executionTimeMs: 0,
    };
  }

  private async actionAssertDisabled(action: ParsedAction): Promise<ActionResult> {
    const isDisabled = await this.page.locator(action.selector).first().isDisabled({ timeout: 10000 });
    return {
      success: isDisabled,
      action,
      assertionPassed: isDisabled,
      errorMessage: isDisabled ? undefined : `El elemento "${action.selector}" está habilitado.`,
      executionTimeMs: 0,
    };
  }

  private async actionAssertValue(action: ParsedAction): Promise<ActionResult> {
    const actualValue = await this.page.locator(action.selector).first().inputValue({ timeout: 10000 });
    const assertionPassed = actualValue === action.expectedText;
    return {
      success: assertionPassed,
      action,
      elementText: actualValue,
      assertionPassed,
      errorMessage: assertionPassed
        ? undefined
        : `Valor esperado: "${action.expectedText}" | Valor real: "${actualValue}"`,
      executionTimeMs: 0,
    };
  }

  private async actionAssertUrl(action: ParsedAction): Promise<ActionResult> {
    const currentUrl = this.page.url();
    const assertionPassed = currentUrl.includes(action.expectedText || action.url || '');
    return {
      success: assertionPassed,
      action,
      elementText: currentUrl,
      assertionPassed,
      errorMessage: assertionPassed
        ? undefined
        : `URL esperada: "${action.expectedText}" | URL actual: "${currentUrl}"`,
      executionTimeMs: 0,
    };
  }

  private async actionAssertTitle(action: ParsedAction): Promise<ActionResult> {
    const title = await this.page.title();
    const assertionPassed = title.toLowerCase().includes((action.expectedText || '').toLowerCase());
    return {
      success: assertionPassed,
      action,
      elementText: title,
      assertionPassed,
      errorMessage: assertionPassed
        ? undefined
        : `Título esperado: "${action.expectedText}" | Título real: "${title}"`,
      executionTimeMs: 0,
    };
  }

  private async actionAssertCount(action: ParsedAction): Promise<ActionResult> {
    const count = await this.page.locator(action.selector).count();
    const expectedCount = parseInt(action.expectedText || '0', 10);
    const assertionPassed = count === expectedCount;
    return {
      success: assertionPassed,
      action,
      elementText: String(count),
      assertionPassed,
      errorMessage: assertionPassed
        ? undefined
        : `Cantidad esperada: ${expectedCount} | Cantidad real: ${count}`,
      executionTimeMs: 0,
    };
  }

  private async actionAssertAttribute(action: ParsedAction): Promise<ActionResult> {
    const parts = (action.expectedText || '').split('=');
    const attrName = parts[0];
    const attrValue = parts.slice(1).join('=');
    const actual = await this.page.locator(action.selector).first().getAttribute(attrName, { timeout: 10000 });
    const assertionPassed = actual === attrValue;
    return {
      success: assertionPassed,
      action,
      elementText: actual,
      assertionPassed,
      errorMessage: assertionPassed
        ? undefined
        : `Atributo [${attrName}]: esperado "${attrValue}" | real "${actual}"`,
      executionTimeMs: 0,
    };
  }

  private async actionScreenshot(action: ParsedAction): Promise<ActionResult> {
    const screenshotBuffer = await this.page.screenshot({ fullPage: true });
    return {
      success: true,
      action,
      screenshot: screenshotBuffer.toString('base64'),
      executionTimeMs: 0,
    };
  }

  private async actionGetText(action: ParsedAction): Promise<ActionResult> {
    const locator = this.page.locator(action.selector).first();
    await locator.waitFor({ state: 'visible', timeout: 10000 });
    const text = await locator.textContent();
    return {
      success: true,
      action,
      elementText: (text || '').trim(),
      executionTimeMs: 0,
    };
  }

  private async actionWait(action: ParsedAction): Promise<ActionResult> {
    const ms = parseInt(action.value || '2000', 10);
    await this.page.waitForTimeout(ms);
    return { success: true, action, executionTimeMs: 0 };
  }

  private async actionScroll(action: ParsedAction): Promise<ActionResult> {
    const direction = (action.value || 'down').toLowerCase();
    if (direction === 'up') {
      await this.page.evaluate(() => window.scrollBy(0, -500));
    } else {
      await this.page.evaluate(() => window.scrollBy(0, 500));
    }
    return { success: true, action, executionTimeMs: 0 };
  }

  private async actionHover(action: ParsedAction): Promise<ActionResult> {
    await this.page.locator(action.selector).first().hover({ timeout: 10000 });
    return { success: true, action, executionTimeMs: 0 };
  }

  // ──────────────────────────────────────────────
  // Utilidades
  // ──────────────────────────────────────────────

  async getCurrentUrl(): Promise<string> {
    return this.page.url();
  }

  async getPageTitle(): Promise<string> {
    return this.page.title();
  }
}
