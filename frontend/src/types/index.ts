// ============================================================
// TIPOS COMPARTIDOS — FRONTEND
// ============================================================

export enum WsEventType {
  INSTRUCTION_RECEIVED = 'instruction_received',
  ACTION_PARSED        = 'action_parsed',
  ACTION_EXECUTING     = 'action_executing',
  ACTION_RESULT        = 'action_result',
  SESSION_CREATED      = 'session_created',
  ERROR                = 'error',
  SCREENSHOT           = 'screenshot',
}

export interface ParsedAction {
  type: string;
  selector?: string;
  expectedText?: string;
  value?: string;
  url?: string;
  description: string;
}

export interface ActionResult {
  success: boolean;
  action: ParsedAction;
  screenshot?: string;
  elementText?: string;
  assertionPassed?: boolean;
  errorMessage?: string;
  executionTimeMs: number;
  instruction?: string;
}

export type MessageRole = 'user' | 'assistant' | 'system' | 'result';
export type MessageStatus = 'pending' | 'success' | 'error' | 'info';

export interface ChatMessage {
  id: string;
  role: MessageRole;
  content: string;
  timestamp: Date;
  status?: MessageStatus;
  parsedAction?: ParsedAction;
  result?: ActionResult;
  screenshot?: string;
}

export interface SessionInfo {
  sessionId?: string;
  sutUrl: string;
  status: 'disconnected' | 'connecting' | 'connected' | 'active';
}
