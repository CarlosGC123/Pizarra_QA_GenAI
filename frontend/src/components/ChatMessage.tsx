import React from 'react';
import { ChatMessage as ChatMessageType } from '../types';
import ReactMarkdown from 'react-markdown';

interface Props {
  message: ChatMessageType;
}

export const ChatMessage: React.FC<Props> = ({ message }) => {
  const isUser = message.role === 'user';
  const isSystem = message.role === 'system';
  const isResult = message.role === 'result';

  const statusColor = {
    success: '#16a34a',
    error: '#dc2626',
    info: '#2563eb',
    pending: '#d97706',
    undefined: '#64748b',
  }[message.status ?? 'undefined'];

  const bgColor = {
    user: '#2563eb',
    assistant: '#f1f5f9',
    system: '#fef3c7',
    result: message.status === 'success' ? '#dcfce7' : message.status === 'error' ? '#fee2e2' : '#f1f5f9',
  }[message.role];

  const textColor = {
    user: '#ffffff',
    assistant: '#1e293b',
    system: '#92400e',
    result: message.status === 'success' ? '#166534' : message.status === 'error' ? '#991b1b' : '#1e293b',
  }[message.role];

  return (
    <div
      style={{
        display: 'flex',
        justifyContent: isUser ? 'flex-end' : 'flex-start',
        marginBottom: '12px',
        gap: '8px',
        alignItems: 'flex-start',
      }}
    >
      {/* Avatar */}
      {!isUser && (
        <div
          style={{
            width: 36,
            height: 36,
            borderRadius: '50%',
            background: isSystem ? '#fbbf24' : isResult ? statusColor : '#6366f1',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: '1rem',
            flexShrink: 0,
            marginTop: 4,
          }}
        >
          {isSystem ? '⚙️' : isResult ? (message.status === 'success' ? '✅' : '❌') : '🤖'}
        </div>
      )}

      {/* Bubble */}
      <div
        style={{
          maxWidth: '78%',
          background: bgColor,
          color: textColor,
          borderRadius: isUser ? '18px 18px 4px 18px' : '4px 18px 18px 18px',
          padding: '10px 14px',
          boxShadow: '0 1px 3px rgba(0,0,0,.1)',
          fontSize: '0.9rem',
          lineHeight: 1.6,
        }}
      >
        {/* Acción parseada */}
        {message.parsedAction && (
          <div
            style={{
              background: 'rgba(0,0,0,.07)',
              borderRadius: 6,
              padding: '6px 10px',
              marginBottom: 8,
              fontSize: '0.8rem',
              fontFamily: 'monospace',
            }}
          >
            <strong>Tipo:</strong> {message.parsedAction.type}
            {message.parsedAction.selector && (
              <> &nbsp;|&nbsp; <strong>Selector:</strong> {message.parsedAction.selector}</>
            )}
            {message.parsedAction.expectedText && (
              <> &nbsp;|&nbsp; <strong>Esperado:</strong> "{message.parsedAction.expectedText}"</>
            )}
          </div>
        )}

        {/* Contenido markdown */}
        <ReactMarkdown>{message.content}</ReactMarkdown>

        {/* Tiempo de ejecución */}
        {message.result && (
          <div style={{ fontSize: '0.75rem', marginTop: 6, opacity: 0.7 }}>
            ⏱ {message.result.executionTimeMs}ms
          </div>
        )}

        {/* Timestamp */}
        <div style={{ fontSize: '0.72rem', marginTop: 4, opacity: 0.6, textAlign: isUser ? 'right' : 'left' }}>
          {message.timestamp.toLocaleTimeString()}
        </div>
      </div>

      {/* Avatar usuario */}
      {isUser && (
        <div
          style={{
            width: 36,
            height: 36,
            borderRadius: '50%',
            background: '#2563eb',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: '1rem',
            flexShrink: 0,
            marginTop: 4,
          }}
        >
          👤
        </div>
      )}
    </div>
  );
};
