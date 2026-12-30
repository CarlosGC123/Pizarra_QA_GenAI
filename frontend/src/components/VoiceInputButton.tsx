import React, { useState, useRef, useCallback, useEffect } from 'react';

// Tipados mínimos para la Web Speech API (aún no están en la lib estándar de TypeScript)
interface ISpeechRecognition extends EventTarget {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  continuous: boolean;
  start(): void;
  stop(): void;
  abort(): void;
  onstart: (() => void) | null;
  onend: (() => void) | null;
  onerror: ((event: Event) => void) | null;
  onresult: ((event: ISpeechRecognitionEvent) => void) | null;
}

interface ISpeechRecognitionEvent extends Event {
  resultIndex: number;
  results: {
    length: number;
    [index: number]: {
      isFinal: boolean;
      [index: number]: { transcript: string };
    };
  };
}

interface ISpeechRecognitionConstructor {
  new (): ISpeechRecognition;
}

function getSpeechRecognitionConstructor(): ISpeechRecognitionConstructor | null {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const w = window as any;
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

interface Props {
  /** Se llama con el texto final transcripto cuando el usuario termina de hablar. */
  onTranscript: (text: string) => void;
  /** Se llama continuamente con texto interino (aún no final). */
  onInterimTranscript?: (text: string) => void;
  disabled?: boolean;
  /** Etiqueta de idioma BCP-47. Por defecto español latinoamericano. */
  language?: string;
}

export const VoiceInputButton: React.FC<Props> = ({
  onTranscript,
  onInterimTranscript,
  disabled = false,
  language = 'es-419',
}) => {
  const [isListening, setIsListening] = useState(false);
  const [isSupported, setIsSupported] = useState(false);
  // Modo siempre-activo: se reinicia automáticamente después de cada instrucción
  const [continuousMode, setContinuousMode] = useState(false);

  const recognitionRef = useRef<ISpeechRecognition | null>(null);
  // Ref para saber si el modo continuo está activo desde dentro de los callbacks
  const continuousModeRef = useRef(false);
  const disabledRef = useRef(disabled);
  // Siempre apunta a la versión más reciente de startListening (evita closures obsoletos)
  const startListeningRef = useRef<() => void>(() => {});
  // Se pone a true cuando onend no pudo reiniciar porque disabled=true
  const shouldRestartRef = useRef(false);

  useEffect(() => {
    setIsSupported(!!getSpeechRecognitionConstructor());
  }, []);

  // Sincronizar refs
  useEffect(() => { continuousModeRef.current = continuousMode; }, [continuousMode]);
  useEffect(() => { disabledRef.current = disabled; }, [disabled]);

  // Cuando disabled pasa de true → false y había una escucha pendiente, reanudar
  useEffect(() => {
    if (!disabled && shouldRestartRef.current && continuousModeRef.current) {
      shouldRestartRef.current = false;
      const t = setTimeout(() => {
        if (!disabledRef.current && continuousModeRef.current) {
          startListeningRef.current();
        }
      }, 150);
      return () => clearTimeout(t);
    }
  }, [disabled]);

  const startListening = useCallback(() => {
    const SR = getSpeechRecognitionConstructor();
    if (!SR) return;

    const recognition = new SR();
    recognition.lang = language;
    recognition.interimResults = true;
    recognition.maxAlternatives = 1;
    recognition.continuous = false; // Usamos reinicio manual para más fiabilidad

    recognition.onstart = () => setIsListening(true);

    recognition.onresult = (event: ISpeechRecognitionEvent) => {
      let interim = '';
      let final = '';
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const transcript = event.results[i][0].transcript;
        if (event.results[i].isFinal) {
          final += transcript;
        } else {
          interim += transcript;
        }
      }
      if (interim && onInterimTranscript) onInterimTranscript(interim);
      if (final) onTranscript(final);
    };

    recognition.onerror = () => {
      setIsListening(false);
      // En modo continuo, reintenta tras un error menor (ej: no-speech)
      setTimeout(() => {
        if (continuousModeRef.current) {
          if (!disabledRef.current) {
            startListeningRef.current();
          } else {
            shouldRestartRef.current = true;
          }
        }
      }, 300);
    };

    recognition.onend = () => {
      setIsListening(false);
      // Si el modo continuo sigue activo, vuelve a escuchar automáticamente
      setTimeout(() => {
        if (continuousModeRef.current) {
          if (!disabledRef.current) {
            startListeningRef.current();
          } else {
            // Bloqueado por isProcessing — el useEffect lo reanudará cuando libere
            shouldRestartRef.current = true;
          }
        }
      }, 200);
    };

    recognitionRef.current = recognition;
    recognition.start();
  }, [language, onTranscript, onInterimTranscript]);

  // Mantener la ref siempre actualizada con la última versión
  useEffect(() => {
    startListeningRef.current = startListening;
  }, [startListening]);

  const stopListening = useCallback(() => {
    recognitionRef.current?.stop();
    setIsListening(false);
  }, []);

  // Al activar modo continuo, arranca; al desactivar, para
  const toggleContinuousMode = useCallback(() => {
    const next = !continuousMode;
    setContinuousMode(next);
    continuousModeRef.current = next;
    if (next && !disabled) {
      shouldRestartRef.current = false;
      startListening();
    } else {
      shouldRestartRef.current = false;
      stopListening();
    }
  }, [continuousMode, disabled, startListening, stopListening]);

  if (!isSupported) return null;

  return (
    <>
      <style>{`
        @keyframes mic-pulse {
          0%, 100% { box-shadow: 0 0 0 0 rgba(220, 38, 38, 0.5); }
          50%       { box-shadow: 0 0 0 8px rgba(220, 38, 38, 0); }
        }
        @keyframes mic-pulse-purple {
          0%, 100% { box-shadow: 0 0 0 0 rgba(124, 58, 237, 0.5); }
          50%       { box-shadow: 0 0 0 8px rgba(124, 58, 237, 0); }
        }
      `}</style>

      {/* Botón de micrófono puntual */}
      <button
        onClick={isListening && !continuousMode ? stopListening : (!continuousMode ? startListening : stopListening)}
        disabled={disabled || continuousMode}
        title={continuousMode ? 'Desactiva el modo continuo para usar el micrófono manual' : isListening ? 'Detener grabación' : 'Grabar instrucción (un turno)'}
        style={{
          background: isListening && !continuousMode ? '#dc2626' : '#7c3aed',
          color: '#fff',
          border: 'none',
          borderRadius: 8,
          height: 32,
          width: 36,
          padding: 0,
          cursor: disabled || continuousMode ? 'not-allowed' : 'pointer',
          opacity: disabled || continuousMode ? 0.4 : 1,
          flexShrink: 0,
          fontSize: '1rem',
          lineHeight: 1,
          transition: 'background .2s',
          animation: isListening && !continuousMode ? 'mic-pulse 1.2s ease-in-out infinite' : 'none',
        }}
      >
        {isListening && !continuousMode ? '⏹️' : '🎤'}
      </button>

      {/* Toggle: modo siempre-activo */}
      <button
        onClick={toggleContinuousMode}
        disabled={disabled}
        title={continuousMode ? 'Modo siempre activo ENCENDIDO — click para desactivar' : 'Activar modo siempre activo (micrófono permanente)'}
        style={{
          background: continuousMode ? '#dc2626' : 'transparent',
          color: continuousMode ? '#fff' : '#64748b',
          border: `2px solid ${continuousMode ? '#dc2626' : '#cbd5e1'}`,
          borderRadius: 8,
          height: 32,
          padding: '0 10px',
          cursor: disabled ? 'not-allowed' : 'pointer',
          opacity: disabled ? 0.4 : 1,
          flexShrink: 0,
          fontSize: '0.72rem',
          fontWeight: 700,
          lineHeight: 1,
          transition: 'all .2s',
          animation: continuousMode && isListening ? 'mic-pulse-purple 1.4s ease-in-out infinite' : 'none',
          whiteSpace: 'nowrap',
        }}
      >
        {continuousMode ? '🔴 Continuo' : '🎙️ Continuo'}
      </button>
    </>
  );
};
