import React, { useState, useRef, KeyboardEvent, useCallback, useEffect } from 'react';
import { VoiceInputButton } from './VoiceInputButton';

const IS_V2 = import.meta.env.VITE_PIZARRA_VERSION === 'v2';

interface Props {
  onSend: (instruction: string) => void;
  isProcessing: boolean;
  isConnected: boolean;
}

const SUGGESTIONS = [
  'Valida que el título de la página dice "Bienvenido a ShopDemo"',
  'Haz clic en el botón "Ver Productos"',
  'Verifica que el primer producto es "Laptop Pro X1"',
  'Navega a la sección de Login',
  'Escribe "admin@shopdemo.com" en el campo de correo',
  'Escribe "admin123" en el campo de contraseña',
  'Haz clic en el botón "Iniciar Sesión"',
  'Verifica que el mensaje de bienvenida está visible',
  'Toma una captura de pantalla',
  'Verifica que la URL contiene "localhost:4000"',
  'Obtén el texto del elemento con id "hero-title"',
  'Verifica que el botón "Ver Productos" está habilitado',
  'Haz scroll hacia abajo',
];

export const InstructionInput: React.FC<Props> = ({ onSend, isProcessing, isConnected }) => {
  const [value, setValue] = useState('');
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [filteredSuggestions, setFilteredSuggestions] = useState<string[]>([]);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  // Refs para que los callbacks de voz lean siempre el valor actual sin ser obsoletos
  const isProcessingRef = useRef(isProcessing);
  const isConnectedRef = useRef(isConnected);
  useEffect(() => { isProcessingRef.current = isProcessing; }, [isProcessing]);
  useEffect(() => { isConnectedRef.current = isConnected; }, [isConnected]);

  const handleChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const v = e.target.value;
    setValue(v);
    if (v.length > 2) {
      const filtered = SUGGESTIONS.filter((s) => s.toLowerCase().includes(v.toLowerCase()));
      setFilteredSuggestions(filtered);
      setShowSuggestions(filtered.length > 0);
    } else {
      setShowSuggestions(false);
    }
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
    if (e.key === 'Escape') setShowSuggestions(false);
  };

  const handleSend = useCallback(() => {
    const trimmed = value.trim();
    if (!trimmed || isProcessing || !isConnected) return;
    onSend(trimmed);
    setValue('');
    setShowSuggestions(false);
  }, [value, isProcessing, isConnected, onSend]);

  // Voice: interim transcript updates the input live; final transcript sends immediately
  const handleInterimTranscript = useCallback((text: string) => {
    setValue(text);
    setShowSuggestions(false);
  }, []);

  const handleFinalTranscript = useCallback(
    (text: string) => {
      setValue(text);
      setShowSuggestions(false);
      // Leer refs para evitar closures obsoletos (isProcessing puede ser stale)
      if (text.trim() && isConnectedRef.current && !isProcessingRef.current) {
        onSend(text.trim());
        setValue('');
      }
    },
    [onSend],
  );

  const pickSuggestion = (s: string) => {
    setValue(s);
    setShowSuggestions(false);
    inputRef.current?.focus();
  };

  return (
    <div style={{ position: 'relative' }}>
      {/* Sugerencias */}
      {showSuggestions && (
        <div
          style={{
            position: 'absolute',
            bottom: '100%',
            left: 0,
            right: 0,
            background: '#fff',
            border: '1px solid #e2e8f0',
            borderRadius: 8,
            boxShadow: '0 -4px 12px rgba(0,0,0,.1)',
            maxHeight: 200,
            overflowY: 'auto',
            zIndex: 10,
            marginBottom: 6,
          }}
        >
          {filteredSuggestions.map((s, i) => (
            <div
              key={i}
              onClick={() => pickSuggestion(s)}
              style={{
                padding: '8px 14px',
                cursor: 'pointer',
                fontSize: '0.85rem',
                color: '#334155',
                borderBottom: '1px solid #f1f5f9',
                transition: 'background .15s',
              }}
              onMouseEnter={(e) => ((e.target as HTMLElement).style.background = '#f8fafc')}
              onMouseLeave={(e) => ((e.target as HTMLElement).style.background = '')}
            >
              💡 {s}
            </div>
          ))}
        </div>
      )}

      {/* Input Area */}
      <div
        style={{
          display: 'flex',
          gap: 8,
          alignItems: 'center',
          background: '#f8fafc',
          border: '2px solid #e2e8f0',
          borderRadius: 10,
          padding: '4px 10px',
          transition: 'border-color .2s',
        }}
        onFocus={() => (document.querySelector('.input-wrapper') as HTMLElement)?.style.setProperty('border-color', '#2563eb')}
      >
        <textarea
          ref={inputRef}
          value={value}
          onChange={handleChange}
          onKeyDown={handleKeyDown}
          placeholder={
            !isConnected
              ? '⚠️ Inicia una sesión para comenzar...'
              : isProcessing
              ? '⏳ Procesando instrucción...'
              : IS_V2
              ? '🎤 Pulsa el micrófono para hablar, o escribe aquí... (Enter para enviar)'
              : '🗣️ Escribe tu instrucción en lenguaje natural... (Enter para enviar)'
          }
          disabled={!isConnected || isProcessing}
          rows={1}
          style={{
            flex: 1,
            background: 'transparent',
            border: 'none',
            outline: 'none',
            resize: 'none',
            fontSize: '0.88rem',
            color: '#1e293b',
            lineHeight: 1.5,
            fontFamily: 'inherit',
          }}
        />
        <button
          onClick={handleSend}
          disabled={!value.trim() || isProcessing || !isConnected}
          style={{
            background: '#2563eb',
            color: '#fff',
            border: 'none',
            borderRadius: 8,
            height: 32,
            padding: '0 14px',
            cursor: 'pointer',
            fontWeight: 700,
            fontSize: '0.82rem',
            opacity: !value.trim() || isProcessing || !isConnected ? 0.5 : 1,
            transition: 'opacity .2s',
            flexShrink: 0,
          }}
        >
          {isProcessing ? '⏳' : '▶ Enviar'}
        </button>

        {/* Voice button — only rendered in v2 */}
        {IS_V2 && (
          <VoiceInputButton
            onTranscript={handleFinalTranscript}
            onInterimTranscript={handleInterimTranscript}
            disabled={!isConnected || isProcessing}
          />
        )}
      </div>

      <div style={{ fontSize: '0.68rem', color: '#94a3b8', marginTop: 2, paddingLeft: 2 }}>
        {IS_V2
          ? '💡 Tip: Enter para enviar · Shift+Enter para nueva línea · 🎤 un turno · 🎙️ Continuo para modo permanente'
          : '💡 Tip: Enter para enviar · Shift+Enter para nueva línea · Escribe para ver sugerencias'}
      </div>
    </div>
  );
};
