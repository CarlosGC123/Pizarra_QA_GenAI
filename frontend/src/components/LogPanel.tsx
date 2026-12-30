import React from 'react';

interface Props {
  logs: string[];
  onClear: () => void;
}

export const LogPanel: React.FC<Props> = ({ logs, onClear }) => {
  return (
    <div
      style={{
        background: '#0f172a',
        borderRadius: 8,
        padding: '10px 14px',
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        overflow: 'hidden',
        border: '1px solid #1e293b',
      }}
    >
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: 8,
          flexShrink: 0,
        }}
      >
        <span style={{ color: '#22d3ee', fontSize: '0.8rem', fontWeight: 700, fontFamily: 'monospace' }}>
          ⚡ LOGS TÉCNICOS
        </span>
        <button
          onClick={onClear}
          style={{
            background: 'transparent',
            border: '1px solid #334155',
            color: '#64748b',
            borderRadius: 4,
            padding: '2px 8px',
            cursor: 'pointer',
            fontSize: '0.72rem',
          }}
        >
          Limpiar
        </button>
      </div>
      <div style={{ flex: 1, overflowY: 'auto', fontFamily: 'monospace', fontSize: '0.75rem' }}>
        {logs.length === 0 ? (
          <div style={{ color: '#475569', padding: '4px 0' }}>Sin logs aún...</div>
        ) : (
          logs.map((log, i) => (
            <div
              key={i}
              style={{
                color: log.includes('❌') ? '#f87171' : log.includes('✅') ? '#4ade80' : log.includes('⚠️') ? '#fbbf24' : '#94a3b8',
                padding: '1px 0',
                lineHeight: 1.5,
                borderBottom: '1px solid rgba(255,255,255,.03)',
              }}
            >
              {log}
            </div>
          ))
        )}
      </div>
    </div>
  );
};
