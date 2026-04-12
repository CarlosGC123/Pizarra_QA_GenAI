import React from 'react';

interface Props {
  screenshot: string | null;
  onRefresh: () => void;
  isConnected: boolean;
}

export const SutViewer: React.FC<Props> = ({ screenshot, onRefresh: _onRefresh, isConnected }) => {
  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        height: '100%',
        background: '#0f172a',
        overflow: 'hidden',
      }}
    >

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
              objectFit: 'cover',
              objectPosition: 'top center',
              display: 'block',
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
