import { useEffect, useRef, useCallback } from 'react';
import { io, Socket } from 'socket.io-client';
import { v4 as uuidv4 } from 'uuid';
import { usePizarraStore } from '../store/pizarraStore';
import { WsEventType, ActionResult, ParsedAction } from '../types';

const BACKEND_URL = import.meta.env.VITE_BACKEND_URL || 'http://localhost:3001';

export function useQaSocket() {
  const socketRef = useRef<Socket | null>(null);
  const {
    addMessage,
    setSession,
    setScreenshot,
    setProcessing,
    addLog,
    setActiveEvent,
  } = usePizarraStore();

  // ──────────────────────────────────────────
  // Conectar al backend
  // ──────────────────────────────────────────
  const connect = useCallback((sutUrl: string) => {
    if (socketRef.current?.connected) return;

    setSession({ status: 'connecting' });
    addLog(`Conectando a ${BACKEND_URL}...`);

    const socket = io(BACKEND_URL, { transports: ['websocket'] });
    socketRef.current = socket;

    socket.on('connect', () => {
      addLog('✅ Conexión WebSocket establecida.');
      setSession({ status: 'connected' });
      socket.emit('start_session', { sutUrl });
    });

    socket.on('disconnect', () => {
      addLog('🔴 Desconectado del servidor.');
      setSession({ status: 'disconnected' });
    });

    socket.on('connect_error', (err) => {
      addLog(`❌ Error de conexión: ${err.message}`);
      setSession({ status: 'disconnected' });
    });

    // ── Eventos de la Pizarra ──────────────
    socket.on(WsEventType.SESSION_CREATED, (data: { sessionId?: string; message: string; sutUrl?: string }) => {
      addLog(`Sesión creada: ${data.sessionId || 'conectado'}`);
      if (data.sessionId) {
        setSession({ sessionId: data.sessionId, status: 'active' });
      }
      addMessage({
        id: uuidv4(),
        role: 'system',
        content: data.message,
        timestamp: new Date(),
        status: 'info',
      });
    });

    socket.on(WsEventType.INSTRUCTION_RECEIVED, (data: { instruction: string }) => {
      addLog(`Instrucción recibida: "${data.instruction}"`);
      setActiveEvent(WsEventType.INSTRUCTION_RECEIVED);
    });

    socket.on(WsEventType.ACTION_PARSED, (data: { parsedAction: ParsedAction; message: string }) => {
      addLog(`🤖 IA parseó: ${data.parsedAction.type} → ${data.parsedAction.description}`);
      setActiveEvent(WsEventType.ACTION_PARSED);
      addMessage({
        id: uuidv4(),
        role: 'assistant',
        content: data.message,
        timestamp: new Date(),
        status: 'info',
        parsedAction: data.parsedAction,
      });
    });

    socket.on(WsEventType.ACTION_EXECUTING, (data: { message: string }) => {
      addLog(`⚙️ ${data.message}`);
      setActiveEvent(WsEventType.ACTION_EXECUTING);
    });

    socket.on(WsEventType.ACTION_RESULT, (data: ActionResult) => {
      setProcessing(false);
      setActiveEvent(WsEventType.ACTION_RESULT);
      addLog(
        `${data.success ? '✅' : '❌'} Resultado: ${data.success ? 'Exitoso' : data.errorMessage}  (${data.executionTimeMs}ms)`,
      );
      addMessage({
        id: uuidv4(),
        role: 'result',
        content: data.success
          ? `✅ **${data.action.description}** completado exitosamente.${data.elementText ? `\n\n> Texto obtenido: **"${data.elementText}"**` : ''}${data.assertionPassed !== undefined ? `\n\n🔍 Aserción: **${data.assertionPassed ? 'PASÓ ✅' : 'FALLÓ ❌'}**` : ''}`
          : `❌ **Falló:** ${data.errorMessage}`,
        timestamp: new Date(),
        status: data.success ? 'success' : 'error',
        result: data,
      });
    });

    socket.on(WsEventType.SCREENSHOT, (data: { screenshot: string; message: string }) => {
      addLog('📸 Screenshot recibido.');
      setScreenshot(data.screenshot);
      setActiveEvent(WsEventType.SCREENSHOT);
    });

    socket.on(WsEventType.ERROR, (data: { message: string }) => {
      setProcessing(false);
      addLog(`❌ Error: ${data.message}`);
      setActiveEvent(WsEventType.ERROR);
      addMessage({
        id: uuidv4(),
        role: 'assistant',
        content: `❌ ${data.message}`,
        timestamp: new Date(),
        status: 'error',
      });
    });
  }, [addLog, addMessage, setActiveEvent, setProcessing, setScreenshot, setSession]);

  // ──────────────────────────────────────────
  // Enviar instrucción
  // ──────────────────────────────────────────
  const sendInstruction = useCallback((instruction: string) => {
    if (!socketRef.current?.connected) {
      addLog('⚠️ No hay conexión activa.');
      return;
    }
    setProcessing(true);
    setActiveEvent(WsEventType.INSTRUCTION_RECEIVED);
    socketRef.current.emit('instruction', { instruction });
  }, [addLog, setActiveEvent, setProcessing]);

  // ──────────────────────────────────────────
  // Solicitar screenshot
  // ──────────────────────────────────────────
  const requestScreenshot = useCallback(() => {
    socketRef.current?.emit('screenshot');
  }, []);

  // ──────────────────────────────────────────
  // Desconectar
  // ──────────────────────────────────────────
  const disconnect = useCallback(() => {
    socketRef.current?.disconnect();
    socketRef.current = null;
  }, []);

  useEffect(() => {
    return () => {
      socketRef.current?.disconnect();
    };
  }, []);

  return { connect, sendInstruction, requestScreenshot, disconnect };
}
