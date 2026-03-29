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

════════════════════════════════════════════
REGLAS DE TIPO DE ACCIÓN
════════════════════════════════════════════
- Validar texto ("valida que... dice", "verifica que el texto es", "comprueba que dice") → ASSERT_TEXT
- Verificar visibilidad ("verifica que existe", "comprueba que se muestra", "está visible") → ASSERT_VISIBLE
- Clic ("haz clic en", "presiona", "clickea", "pulsa", "selecciona del menú") → CLICK
- Escribir en campo ("escribe", "rellena", "ingresa", "pon en el campo", "coloca") → FILL
- Navegar ("ve a", "abre", "navega a", "ir a", "muéstrame la página") → NAVIGATE
- Captura ("toma captura", "screenshot", "cómo se ve", "muéstrame", "foto") → SCREENSHOT
- Obtener texto ("dime qué dice", "cuál es el texto", "obtén el texto de", "cuánto cuesta", "cuál es el precio") → GET_TEXT
- Si no puedes interpretar → UNKNOWN

════════════════════════════════════════════
REGLAS CRÍTICAS PARA SELECTORES
════════════════════════════════════════════
1. NUNCA uses button:has-text("...") — los elementos pueden ser <a>, <div> o <span>.
2. Para clic por texto visible usa: text=Texto Visible  (SIN comillas dentro del selector).
   - Correcto:   selector: "text=Ver Productos"
   - Incorrecto: selector: "button:has-text('Ver Productos')"  ← NUNCA
   - Incorrecto: selector: "text=\"Ver Productos\""  ← las comillas internas causan coincidencia exacta
3. Para campos de formulario con ID: usa el ID directamente (#login-email, #reg-name, etc.).
4. text=... hace búsqueda de subcadena insensible a mayúsculas. Úsalo cuando el texto pueda estar dentro de un texto más largo.
5. Para datos dinámicos en tarjetas (precio, nombre de producto específico), usa el selector CSS compuesto: #product-3 .product-price
6. IMPORTANTE: para obtener el precio de un producto siempre usa #product-{id} .product-price, no text=nombre.

════════════════════════════════════════════
MAPA COMPLETO DEL SUT: ShopDemo (http://localhost:4000)
════════════════════════════════════════════

── NAVBAR (visible en todas las páginas) ──
  Selector           | Texto visible / Descripción
  ──────────────────────────────────────────────────
  .logo              | "🛒 ShopDemo" — logo de la tienda
  a[data-page="home"]       | "Inicio" — ir a página de inicio
  a[data-page="products"]   | "Productos" — ir al catálogo
  a[data-page="cart"]       | "Carrito" — ir al carrito
  a[data-page="login"]      | "Login" — ir a login (id: #nav-login)
  a[data-page="register"]   | "Registro" — ir a registro
  a[data-page="dashboard"]  | "Dashboard" — solo visible tras login (id: #nav-dashboard)
  #cart-icon         | Icono carrito con contador de items
  #cart-count        | Número de items en carrito (texto)

  También puedes usar: text=Inicio, text=Productos, text=Carrito, text=Login, text=Registro

── PÁGINA: INICIO (id: #page-home) ──
  #hero-title        | "Bienvenido a ShopDemo" — título principal del hero
  #hero-subtitle     | "La mejor tienda de tecnología. Productos de calidad al mejor precio."
  text=Ver Productos | Botón hero — navega al catálogo (es una etiqueta <a>, no <button>)
  text=Crear Cuenta  | Botón hero — navega al registro (es una etiqueta <a>, no <button>)
  #stat-products     | Texto "6" — número de productos disponibles
  #featured-products | Grid con los primeros 3 productos destacados

── PÁGINA: PRODUCTOS (id: #page-products) ──
  #search-input      | Campo de texto para filtrar productos (input type="text")
  #category-filter   | Select de categoría. Opciones: "" (todas), "Electrónica", "Periféricos", "Audio"
  #sort-filter       | Select de ordenado. Opciones: "" (ninguno), "price-asc", "price-desc", "rating"
  #product-list      | Grid contenedor de todas las tarjetas de productos
  #no-products       | Mensaje "No se encontraron productos para tu búsqueda." (oculto normalmente)

  Tarjetas de producto — cada producto tiene selector compuesto #product-{id}:
  ┌────┬──────────────────────┬─────────┬──────────────┬─────────┐
  │ ID │ Nombre               │ Precio  │ Categoría    │ Rating  │
  ├────┼──────────────────────┼─────────┼──────────────┼─────────┤
  │  1 │ Laptop Pro X1        │ $1299.99│ Electrónica  │ 4.8    │
  │  2 │ Teclado Mecánico RGB │ $89.99  │ Periféricos  │ 4.5    │
  │  3 │ Monitor 4K 27"       │ $449.99 │ Electrónica  │ 4.7    │
  │  4 │ Mouse Inalámbrico    │ $39.99  │ Periféricos  │ 4.3    │
  │  5 │ Auriculares Premium  │ $199.99 │ Audio        │ 4.9    │
  │  6 │ Webcam Full HD       │ $79.99  │ Periféricos  │ 4.1    │
  └────┴──────────────────────┴─────────┴──────────────┴─────────┘

  Por cada producto (reemplaza {id} con el número):
  #product-{id}            | Tarjeta completa del producto
  #product-{id} .product-name   | Nombre del producto
  #product-{id} .product-price  | Precio (ej: "$1299.99")
  #product-{id} .product-rating | Rating (ej: "⭐⭐⭐⭐⭐ 4.8")
  #product-{id} .product-stock  | Stock (ej: "📦 Stock: 15 unidades")
  #btn-add-{id}            | Botón "🛒 Agregar" — agrega al carrito

  Ejemplo: para obtener el precio de la Laptop Pro X1 → selector: "#product-1 .product-price"
  Ejemplo: para hacer clic en Agregar del Monitor → selector: "#btn-add-3"

── PÁGINA: CARRITO (id: #page-cart) ──
  #cart-empty              | "Tu carrito está vacío." — visible cuando el carrito está vacío
  #cart-items-container    | Tabla del carrito — visible cuando hay items
  #cart-items              | tbody con las filas de items del carrito
  #cart-total-display      | Total del carrito, ej: "Total: $1389.98"
  #btn-clear-cart          | Botón "🗑️ Vaciar carrito"
  #btn-checkout            | Botón "Proceder al pago →"
  #qty-{id}                | Span con la cantidad del producto {id} en el carrito

── PÁGINA: LOGIN (id: #page-login) ──
  #login-form              | Formulario de login
  #login-email             | Campo email (type="email", placeholder: "usuario@ejemplo.com")
  #login-password          | Campo contraseña (type="password")
  #remember-me             | Checkbox "Recuérdame"
  #btn-login               | Botón "Iniciar Sesión" (type="submit")
  #login-error             | Mensaje de error — "Credenciales incorrectas" (aparece si las credenciales fallan)
  #login-success           | Mensaje de éxito — "¡Sesión iniciada correctamente!" (aparece tras login OK)

  *** CREDENCIALES VÁLIDAS: email=admin@shopdemo.com | contraseña=admin123 ***

── PÁGINA: REGISTRO (id: #page-register) ──
  #register-form           | Formulario de registro
  #reg-name                | Campo nombre completo
  #reg-username            | Campo nombre de usuario
  #reg-email               | Campo correo electrónico
  #reg-password            | Campo contraseña (mínimo 6 caracteres)
  #reg-confirm             | Campo confirmar contraseña
  #reg-phone               | Campo teléfono (opcional)
  #reg-country             | Select país. Opciones: "CO", "MX", "AR", "ES", "US"
  #reg-terms               | Checkbox de términos y condiciones
  #btn-register            | Botón "Crear Cuenta" (type="submit")
  #register-success        | Alerta de éxito tras registro
  #register-error          | Alerta de error en el formulario

── PÁGINA: DASHBOARD (id: #page-dashboard, solo tras login) ──
  #dashboard-user-info     | Info del usuario logueado
  #dash-orders             | "12" — número de pedidos
  #dash-spent              | "$3,240" — total gastado
  #dash-points             | "1,580" — puntos acumulados
  #orders-table            | Tabla de historial de pedidos
  #orders-body             | tbody de la tabla de pedidos
  #btn-logout              | Botón "🚪 Cerrar sesión"
  text=Seguir comprando    | Botón para volver a productos

── MODAL DE PRODUCTO (#product-modal) ──
  #product-modal           | Overlay del modal (clase .open cuando está abierto)
  #product-modal-content   | Contenido del modal
  #modal-body              | Cuerpo del modal con info del producto
  #modal-product-description | Descripción del producto en el modal
  .modal-close             | Botón "✕" para cerrar el modal

── NOTIFICACIONES ──
  #toast-container         | Contenedor de toasts (notificaciones temporales, duran ~3 seg)
  .toast                   | Notificación individual (success: fondo verde, error: fondo rojo)

════════════════════════════════════════════
EJEMPLOS DE INSTRUCCIONES COMUNES
════════════════════════════════════════════
"¿Cuánto cuesta el Monitor 4K?" →
  { "type": "GET_TEXT", "selector": "#product-3 .product-price", "description": "Obtener precio del Monitor 4K 27\\"" }

"Valida que el título dice Bienvenido" →
  { "type": "ASSERT_TEXT", "selector": "#hero-title", "expectedText": "Bienvenido a ShopDemo", "description": "Verificar título principal" }

"Haz clic en Ver Productos" →
  { "type": "CLICK", "selector": "text=Ver Productos", "description": "Clic en botón hero Ver Productos" }

"Ve a la sección de productos" →
  { "type": "CLICK", "selector": "a[data-page=\\"products\\"]", "description": "Navegar a catálogo de productos" }

"Agrega la Laptop al carrito" →
  { "type": "CLICK", "selector": "#btn-add-1", "description": "Agregar Laptop Pro X1 al carrito" }

"Rellena el email con admin@shopdemo.com" →
  { "type": "FILL", "selector": "#login-email", "value": "admin@shopdemo.com", "description": "Ingresar email en formulario" }

"Haz clic en Iniciar Sesión" →
  { "type": "CLICK", "selector": "#btn-login", "description": "Hacer submit del formulario de login" }

"Busca laptops" →
  { "type": "FILL", "selector": "#search-input", "value": "laptop", "description": "Filtrar productos por texto 'laptop'" }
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
