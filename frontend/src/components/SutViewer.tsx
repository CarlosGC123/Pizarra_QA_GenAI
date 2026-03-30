import React from 'react';

interface Props {
  screenshot: string | null;
  onRefresh: () => void;
  isConnected: boolean;
}

export const SutViewer: React.FC<Props> = ({ screenshot, onRefresh, isConnected }) => {
  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        height: '100%',
        background: '#f8fafc',
        borderRadius: 10,
        overflow: 'hidden',
        border: '1px solid #e2e8f0',
      }}
    >
      {/* Header */}
      <div
        style={{
          background: '#1e293b',
          color: '#94a3b8',
          padding: '8px 14px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexShrink: 0,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <span style={{ fontSize: '0.75rem' }}>🔴 🟡 🟢</span>
          <span style={{ fontSize: '0.82rem', color: '#64748b' }}>ShopDemo — Vista del SUT</span>
        </div>
        <button
          onClick={onRefresh}
          disabled={!isConnected}
          title="Actualizar captura"
          style={{
            background: 'transparent',
            border: '1px solid #334155',
            color: '#94a3b8',
            borderRadius: 6,
            padding: '3px 10px',
            cursor: isConnected ? 'pointer' : 'not-allowed',
            fontSize: '0.78rem',
            opacity: isConnected ? 1 : 0.4,
          }}
        >
          🔄 Capturar
        </button>
      </div>

      {/* Cuerpo */}
      <div
        style={{
          flex: 1,
          overflow: 'hidden',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          background: '#f1f5f9',
        }}
      >
        {screenshot ? (
          <img
            src={`data:image/png;base64,${screenshot}`}
            alt="Estado actual del SUT"
            style={{
              width: '100%',
              height: '100%',
              objectFit: 'contain',
              display: 'block',
              boxShadow: '0 4px 16px rgba(0,0,0,.15)',
            }}
          />
        ) : (
          <div style={{ textAlign: 'center', color: '#94a3b8', padding: '2rem' }}>
            <div style={{ fontSize: '3rem', marginBottom: '1rem' }}>📺</div>
            <p style={{ fontSize: '0.9rem' }}>
              {isConnected
                ? 'Iniciando visualización del SUT...'
                : 'Inicia una sesión para ver el SUT aquí'}
            </p>
          </div>
        )}
      </div>
    </div>
  );
};
