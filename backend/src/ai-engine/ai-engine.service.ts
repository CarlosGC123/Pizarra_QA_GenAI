import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import OpenAI from 'openai';
import { ActionType, ParsedAction } from '../shared/types';

/**
 * Motor de Inteligencia Artificial.
 *
 * Responsabilidades:
 *  1. Recibir una instrucción en lenguaje natural del QA.
 *  2. Enviarla a un LLM (OpenAI GPT-4o) con un system-prompt especializado.
 *  3. Recibir una respuesta estructurada (JSON) con la acción a ejecutar.
 *  4. Devolver un objeto ParsedAction tipado.
 */
@Injectable()
export class AiEngineService {
  private readonly logger = new Logger(AiEngineService.name);
  private readonly openai: OpenAI;

  constructor(private readonly config: ConfigService) {
    this.openai = new OpenAI({
      apiKey: this.config.get<string>('OPENAI_API_KEY'),
    });
  }

  /**
   * System-prompt especializado en QA automatizado.
   * Le indica al modelo que trabaja como intérprete de instrucciones de testing.
   */
  private buildSystemPrompt(): string {
    return `
Eres un asistente experto en QA (Quality Assurance) y automatización de pruebas.
Tu rol es interpretar instrucciones en lenguaje natural de un tester y traducirlas
a una acción estructurada que puede ejecutarse con Playwright sobre una aplicación web.

Siempre responde con un objeto JSON con EXACTAMENTE esta estructura, sin texto adicional:

{
  "type": "<ActionType>",
  "selector": "<CSS selector o texto visible - opcional>",
  "expectedText": "<texto esperado para aserciones - opcional>",
  "value": "<valor para inputs/selects - opcional>",
  "url": "<URL para navegación - opcional>",
  "description": "<descripción corta en español de lo que vas a hacer>"
}

Los valores válidos para "type" son:
${Object.values(ActionType).join(', ')}

Reglas importantes:
- Para instrucciones de validación de texto ("valida que...", "verifica que el texto...", "comprueba que dice...") usa ASSERT_TEXT.
- Para instrucciones de visibilidad ("verifica que existe", "comprueba que se muestra") usa ASSERT_VISIBLE.
- Para hacer clic ("haz clic en", "presiona el botón", "clickea") usa CLICK.
- Para escribir texto ("escribe", "rellena el campo", "ingresa") usa FILL.
- Para navegar ("ve a", "abre la página", "navega a") usa NAVIGATE.
- Para capturar pantalla ("toma captura", "muéstrame cómo se ve") usa SCREENSHOT.
- Para obtener el texto de un elemento ("dime qué dice", "obtén el texto de") usa GET_TEXT.
- Si el selector hace referencia a texto visible, usa text="..." como selector de Playwright.
- Si es un botón por texto, usa button:has-text("...").
- Si no puedes interpretar la instrucción, usa UNKNOWN.

Contexto del sistema sujeto a prueba (SUT):
- Es una tienda online demo llamada "ShopDemo".
- Tiene las secciones: Inicio, Productos, Carrito, Login, Registro, Dashboard.
- Los elementos clave tienen IDs descriptivos como: #product-list, #cart-count, #login-form, etc.
`;
  }

  /**
   * Interpreta una instrucción en lenguaje natural y retorna una acción estructurada.
   */
  async parseInstruction(instruction: string, context?: string): Promise<ParsedAction> {
    this.logger.log(`Procesando instrucción: "${instruction}"`);

    try {
      const response = await this.openai.chat.completions.create({
        model: 'gpt-4o',
        temperature: 0,
        response_format: { type: 'json_object' },
        messages: [
          { role: 'system', content: this.buildSystemPrompt() },
          ...(context
            ? [{ role: 'assistant' as const, content: `Contexto previo: ${context}` }]
            : []),
          { role: 'user', content: instruction },
        ],
      });

      const raw = response.choices[0].message.content;
      this.logger.debug(`Respuesta IA raw: ${raw}`);

      const parsed = JSON.parse(raw) as ParsedAction;

      // Validar que el tipo sea conocido
      if (!Object.values(ActionType).includes(parsed.type)) {
        parsed.type = ActionType.UNKNOWN;
      }

      return parsed;
    } catch (error) {
      this.logger.error(`Error en AiEngineService.parseInstruction: ${error.message}`);
      return {
        type: ActionType.UNKNOWN,
        description: `No se pudo interpretar la instrucción: ${error.message}`,
      };
    }
  }

  /**
   * Genera un resumen inteligente de una sesión de prueba completa.
   */
  async generateSessionSummary(history: string): Promise<string> {
    const response = await this.openai.chat.completions.create({
      model: 'gpt-4o',
      messages: [
        {
          role: 'system',
          content:
            'Eres un experto en QA. Resume brevemente en español los resultados de la sesión de pruebas proporcionada. Destaca qué pasó, qué validaciones se realizaron, cuáles pasaron y cuáles fallaron. Sé conciso y profesional.',
        },
        { role: 'user', content: history },
      ],
    });

    return response.choices[0].message.content;
  }
}
