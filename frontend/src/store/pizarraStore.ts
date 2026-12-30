import { create } from 'zustand';
import { ChatMessage, SessionInfo, WsEventType } from '../types';

interface PizarraStore {
  // Mensajes del chat
  messages: ChatMessage[];
  addMessage: (msg: ChatMessage) => void;
  updateLastMessage: (update: Partial<ChatMessage>) => void;
  clearMessages: () => void;

  // Sesión
  session: SessionInfo;
  setSession: (s: Partial<SessionInfo>) => void;

  // Screenshot actual del SUT
  currentScreenshot: string | null;
  setScreenshot: (src: string | null) => void;

  // Estado de carga
  isProcessing: boolean;
  setProcessing: (v: boolean) => void;

  // Logs técnicos
  logs: string[];
  addLog: (msg: string) => void;
  clearLogs: () => void;

  // Evento activo
  activeEvent: WsEventType | null;
  setActiveEvent: (e: WsEventType | null) => void;
}

export const usePizarraStore = create<PizarraStore>((set) => ({
  messages: [],
  addMessage: (msg) => set((s) => ({ messages: [...s.messages, msg] })),
  updateLastMessage: (update) =>
    set((s) => {
      const msgs = [...s.messages];
      if (msgs.length === 0) return {};
      msgs[msgs.length - 1] = { ...msgs[msgs.length - 1], ...update };
      return { messages: msgs };
    }),
  clearMessages: () => set({ messages: [] }),

  session: { sutUrl: 'http://localhost:4000', status: 'disconnected' },
  setSession: (s) => set((prev) => ({ session: { ...prev.session, ...s } })),

  currentScreenshot: null,
  setScreenshot: (src) => set({ currentScreenshot: src }),

  isProcessing: false,
  setProcessing: (v) => set({ isProcessing: v }),

  logs: [],
  addLog: (msg) =>
    set((s) => ({
      logs: [`[${new Date().toLocaleTimeString()}] ${msg}`, ...s.logs].slice(0, 200),
    })),
  clearLogs: () => set({ logs: [] }),

  activeEvent: null,
  setActiveEvent: (e) => set({ activeEvent: e }),
}));
