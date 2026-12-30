import React, { useRef, useEffect, useState, useCallback } from 'react';
import { v4 as uuidv4 } from 'uuid';
import { usePizarraStore } from '../store/pizarraStore';
import { useQaSocket } from '../hooks/useQaSocket';
import { ChatMessage } from './ChatMessage';
import { InstructionInput } from './InstructionInput';
import { SutViewer } from './SutViewer';
import { LogPanel } from './LogPanel';

const VERSION = import.meta.env.VITE_PIZARRA_VERSION ?? 'v1';
const IS_V2 = VERSION === 'v2';

export const PizarraBoard: React.FC = () => {
  const {
    messages,
    addMessage,
    clearMessages,
    session,
    setSession,
    currentScreenshot,
    isProcessing,
    logs,
    clearLogs,
  } = usePizarraStore();

  const { connect, sendInstruction, requestScreenshot, disconnect } = useQaSocket();
  const chatEndRef = useRef<HTMLDivElement>(null);
  const [sutUrlInput, setSutUrlInput] = useState('http://localhost:4000');
  const [activeTab, setActiveTab] = useState<'chat' | 'logs'>('chat');

  const isConnected = session.status === 'connected' || session.status === 'active';

  // Auto-scroll
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleConnect = useCallback(() => {
    setSession({ sutUrl: sutUrlInput });
    connect(sutUrlInput);
  }, [sutUrlInput, connect, setSession]);

  const handleDisconnect = useCallback(() => {
    disconnect();
    setSession({ status: 'disconnected', sessionId: undefined });
  }, [disconnect, setSession]);

  const handleSend = useCallback(
    (instruction: string) => {
      addMessage({
        id: uuidv4(),
        role: 'user',
        content: instruction,
        timestamp: new Date(),
      });
      sendInstruction(instruction);
    },
    [addMessage, sendInstruction],
  );

  const statusLabel = {
    disconnected: { label: '🔴 Desconectado', color: '#dc2626' },
    connecting: { label: '🟡 Conectando...', color: '#d97706' },
    connected: { label: '🟢 Conectado', color: '#16a34a' },
    active: { label: '🟢 Sesión activa', color: '#16a34a' },
  }[session.status];

  return (
    <div
      style={{
        display: 'grid',
        gridTemplateColumns: '28fr 72fr',
        gridTemplateRows: 'auto 1fr auto',
        height: '100vh',
        background: '#f8fafc',
        fontFamily: "'Segoe UI', system-ui, sans-serif",
        gap: 0,
      }}
    >
      {/* ── Header ─────────────────────────────────────── */}
      <header
        style={{
          gridColumn: '1 / -1',
          background: 'linear-gradient(135deg, #1e1b4b, #312e81)',
          color: '#fff',
          padding: '7px 20px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          boxShadow: '0 2px 12px rgba(0,0,0,.25)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <h1 style={{ fontSize: '1.15rem', fontWeight: 800, margin: 0, display: 'flex', alignItems: 'center', gap: 8 }}>
            🖊️ Pizarra Interactiva QA
            <span
              style={{
                fontSize: '0.6rem',
                fontWeight: 700,
                background: IS_V2 ? '#7c3aed' : 'rgba(255,255,255,.2)',
                color: '#fff',
                borderRadius: 4,
                padding: '2px 6px',
                letterSpacing: '0.05em',
              }}
            >
              {IS_V2 ? '🎤 v2.0' : 'v1.0'}
            </span>
          </h1>
          <span style={{ fontSize: '0.72rem', opacity: 0.55, borderLeft: '1px solid rgba(255,255,255,.2)', paddingLeft: 10 }}>
            Automatización conversacional de pruebas con IA
          </span>
        </div>

        {/* Conexión */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <input
            value={sutUrlInput}
            onChange={(e) => setSutUrlInput(e.target.value)}
            placeholder="URL del SUT"
            style={{
              padding: '5px 10px',
              borderRadius: 6,
              border: '1px solid rgba(255,255,255,.3)',
              background: 'rgba(255,255,255,.1)',
              color: '#fff',
              fontSize: '0.82rem',
              width: 200,
            }}
          />
          <button
            onClick={isConnected ? handleDisconnect : handleConnect}
            style={{
              background: isConnected ? '#dc2626' : '#16a34a',
              color: '#fff',
              border: 'none',
              borderRadius: 6,
              padding: '6px 14px',
              cursor: 'pointer',
              fontWeight: 600,
              fontSize: '0.85rem',
            }}
          >
            {isConnected ? '🔌 Desconectar' : '▶ Iniciar sesión'}
          </button>
          <span style={{ fontSize: '0.82rem', color: statusLabel.color, background: 'rgba(255,255,255,.1)', padding: '4px 10px', borderRadius: 6 }}>
            {statusLabel.label}
          </span>
          {session.sessionId && (
            <span style={{ fontSize: '0.7rem', opacity: 0.5 }}>
              ID: {session.sessionId.slice(0, 8)}
            </span>
          )}
        </div>
      </header>

      {/* ── Panel Izquierdo: Chat ─────────────────────── */}
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          borderRight: '1px solid #e2e8f0',
          overflow: 'hidden',
        }}
      >
        {/* Tab bar */}
        <div
          style={{
            display: 'flex',
            borderBottom: '1px solid #e2e8f0',
            background: '#fff',
            flexShrink: 0,
          }}
        >
          {(['chat', 'logs'] as const).map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              style={{
                flex: 1,
                padding: '7px',
                border: 'none',
                background: activeTab === tab ? '#f8fafc' : '#fff',
                borderBottom: activeTab === tab ? '2px solid #2563eb' : '2px solid transparent',
                cursor: 'pointer',
                fontWeight: activeTab === tab ? 700 : 400,
                color: activeTab === tab ? '#2563eb' : '#64748b',
                fontSize: '0.85rem',
                transition: 'all .15s',
              }}
            >
              {tab === 'chat' ? '💬 Chat QA' : '⚡ Logs técnicos'}
            </button>
          ))}
        </div>

        {/* Chat */}
        {activeTab === 'chat' && (
          <>
            <div
              style={{
                flex: 1,
                overflowY: 'auto',
                padding: '16px',
              }}
            >
              {messages.length === 0 ? (
                <div style={{ textAlign: 'center', color: '#94a3b8', paddingTop: '3rem' }}>
                  <div style={{ fontSize: '3rem', marginBottom: '1rem' }}>🖊️</div>
                  <p style={{ fontWeight: 700, marginBottom: '.5rem' }}>Pizarra Interactiva QA</p>
                  <p style={{ fontSize: '0.85rem' }}>
                    Inicia una sesión y comienza a dar instrucciones en lenguaje natural.
                  </p>
                  <div style={{ marginTop: '1.5rem', textAlign: 'left', background: '#f1f5f9', borderRadius: 8, padding: '1rem', fontSize: '0.82rem', color: '#475569' }}>
                    <strong>Ejemplos de instrucciones:</strong>
                    <ul style={{ paddingLeft: '1.2rem', marginTop: '.5rem', lineHeight: 2 }}>
                      <li>Valida que el título dice "Bienvenido a ShopDemo"</li>
                      <li>Haz clic en el botón "Ver Productos"</li>
                      <li>Verifica que el primer producto es "Laptop Pro X1"</li>
                      <li>Escribe "admin@shopdemo.com" en el campo de email</li>
                      <li>Comprueba que el precio del producto es "$1,299.99"</li>
                    </ul>
                  </div>
                </div>
              ) : (
                messages.map((msg) => <ChatMessage key={msg.id} message={msg} />)
              )}
              <div ref={chatEndRef} />
            </div>

            {/* Botón limpiar */}
            {messages.length > 0 && (
              <div style={{ padding: '4px 16px', flexShrink: 0, background: '#fff', borderTop: '1px solid #f1f5f9' }}>
                <button
                  onClick={clearMessages}
                  style={{ background: 'transparent', border: 'none', color: '#94a3b8', cursor: 'pointer', fontSize: '0.78rem' }}
                >
                  🗑️ Limpiar chat
                </button>
              </div>
            )}
          </>
        )}

        {/* Logs */}
        {activeTab === 'logs' && (
          <div style={{ flex: 1, overflow: 'hidden', padding: '10px' }}>
            <LogPanel logs={logs} onClear={clearLogs} />
          </div>
        )}
      </div>

      {/* ── Panel Derecho: SUT Viewer ─────────────────── */}
      <div style={{ overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
        {/* Mini barra superior del SUT */}
        <div style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '3px 10px',
          background: '#1e293b',
          flexShrink: 0,
        }}>
          <span style={{ fontSize: '0.72rem', color: '#64748b' }}>🔴 🟡 🟢&nbsp;&nbsp;ShopDemo — Vista del SUT</span>
          <button
            onClick={requestScreenshot}
            disabled={!isConnected}
            title="Actualizar captura"
            style={{
              background: 'transparent',
              border: '1px solid #334155',
              color: '#94a3b8',
              borderRadius: 5,
              padding: '1px 8px',
              cursor: isConnected ? 'pointer' : 'not-allowed',
              fontSize: '0.7rem',
              opacity: isConnected ? 1 : 0.4,
            }}
          >
            🔄 Capturar
          </button>
        </div>
        <div style={{ flex: 1, overflow: 'hidden' }}>
          <SutViewer
            screenshot={currentScreenshot}
            onRefresh={requestScreenshot}
            isConnected={isConnected}
          />
        </div>
      </div>

      {/* ── Footer: Input de instrucciones ───────────── */}
      <div
        style={{
          gridColumn: '1 / -1',
          padding: '6px 16px',
          background: '#fff',
          borderTop: '2px solid #e2e8f0',
          boxShadow: '0 -2px 12px rgba(0,0,0,.06)',
        }}
      >
        <InstructionInput
          onSend={handleSend}
          isProcessing={isProcessing}
          isConnected={isConnected}
        />
      </div>
    </div>
  );
};
