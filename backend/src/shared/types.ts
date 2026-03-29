// ============================================================
// TIPOS COMPARTIDOS DE LA PIZARRA INTERACTIVA QA
// ============================================================

/**
 * Representa una instrucción enviada por el QA en lenguaje natural.
 */
export interface QAInstruction {
  sessionId: string;
  instruction: string;
  timestamp: Date;
}

/**
 * Resultado de la ejecución de una acción sobre el SUT.
 */
export interface ActionResult {
  success: boolean;
  action: ParsedAction;
  screenshot?: string;       // base64 PNG
  elementText?: string;
  assertionPassed?: boolean;
  errorMessage?: string;
  executionTimeMs: number;
}

/**
 * Acción parseada por el motor de IA.
 */
export interface ParsedAction {
  type: ActionType;
  selector?: string;
  expectedText?: string;
  value?: string;
  url?: string;
  description: string;      // descripción en lenguaje natural de lo que se va a ejecutar
}

/**
 * Tipos de acciones que puede ejecutar el runner sobre el SUT.
 */
export enum ActionType {
  // Navegación
  NAVIGATE = 'NAVIGATE',
  GO_BACK = 'GO_BACK',
  RELOAD = 'RELOAD',

  // Interacción
  CLICK = 'CLICK',
  FILL = 'FILL',
  SELECT = 'SELECT',
  CLEAR = 'CLEAR',
  PRESS_KEY = 'PRESS_KEY',

  // Validaciones / Aserciones
  ASSERT_TEXT = 'ASSERT_TEXT',
  ASSERT_VISIBLE = 'ASSERT_VISIBLE',
  ASSERT_HIDDEN = 'ASSERT_HIDDEN',
  ASSERT_ENABLED = 'ASSERT_ENABLED',
  ASSERT_DISABLED = 'ASSERT_DISABLED',
  ASSERT_VALUE = 'ASSERT_VALUE',
  ASSERT_URL = 'ASSERT_URL',
  ASSERT_TITLE = 'ASSERT_TITLE',
  ASSERT_COUNT = 'ASSERT_COUNT',
  ASSERT_ATTRIBUTE = 'ASSERT_ATTRIBUTE',

  // Captura
  SCREENSHOT = 'SCREENSHOT',
  GET_TEXT = 'GET_TEXT',

  // Control
  WAIT = 'WAIT',
  SCROLL = 'SCROLL',
  HOVER = 'HOVER',

  // Desconocido
  UNKNOWN = 'UNKNOWN',
}

/**
 * Sesión de trabajo de un QA.
 */
export interface QASession {
  id: string;
  createdAt: Date;
  sutUrl: string;
  history: SessionEvent[];
  status: 'active' | 'idle' | 'closed';
}

/**
 * Evento registrado en la sesión.
 */
export interface SessionEvent {
  id: string;
  timestamp: Date;
  instruction: string;
  parsedAction: ParsedAction;
  result: ActionResult;
}

/**
 * Mensaje de evento WebSocket enviado al cliente.
 */
export interface WsEvent {
  type: WsEventType;
  payload: unknown;
}

export enum WsEventType {
  INSTRUCTION_RECEIVED = 'instruction_received',
  ACTION_PARSED = 'action_parsed',
  ACTION_EXECUTING = 'action_executing',
  ACTION_RESULT = 'action_result',
  SESSION_CREATED = 'session_created',
  ERROR = 'error',
  SCREENSHOT = 'screenshot',
}
