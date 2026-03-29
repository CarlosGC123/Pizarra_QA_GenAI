import React, { useState, useRef, useCallback, useEffect } from 'react';

// Minimal typings for the Web Speech API (not yet in TypeScript's standard lib)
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
  /** Called with the final transcribed text when the user stops speaking. */
  onTranscript: (text: string) => void;
  /** Called continuously with interim (not-yet-final) transcription. */
  onInterimTranscript?: (text: string) => void;
  disabled?: boolean;
  /** BCP-47 language tag. Defaults to Spanish (Latin America). */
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
  const recognitionRef = useRef<ISpeechRecognition | null>(null);

  useEffect(() => {
    setIsSupported(!!getSpeechRecognitionConstructor());
  }, []);

  const startListening = useCallback(() => {
    const SR = getSpeechRecognitionConstructor();
    if (!SR) return;

    const recognition = new SR();
    recognition.lang = language;
    recognition.interimResults = true;
    recognition.maxAlternatives = 1;
    recognition.continuous = false;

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

    recognition.onerror = () => setIsListening(false);
    recognition.onend = () => setIsListening(false);

    recognitionRef.current = recognition;
    recognition.start();
  }, [language, onTranscript, onInterimTranscript]);

  const stopListening = useCallback(() => {
    recognitionRef.current?.stop();
    setIsListening(false);
  }, []);

  if (!isSupported) return null;

  return (
    <>
      {/* Pulse animation injected once */}
      <style>{`
        @keyframes mic-pulse {
          0%, 100% { box-shadow: 0 0 0 0 rgba(220, 38, 38, 0.5); }
          50%       { box-shadow: 0 0 0 8px rgba(220, 38, 38, 0); }
        }
      `}</style>
      <button
        onClick={isListening ? stopListening : startListening}
        disabled={disabled}
        title={isListening ? 'Detener grabación (click para parar)' : 'Hablar instrucción (click para grabar)'}
        style={{
          background: isListening ? '#dc2626' : '#7c3aed',
          color: '#fff',
          border: 'none',
          borderRadius: 8,
          padding: '8px 14px',
          cursor: disabled ? 'not-allowed' : 'pointer',
          opacity: disabled ? 0.5 : 1,
          flexShrink: 0,
          fontSize: '1.15rem',
          lineHeight: 1,
          transition: 'background .2s',
          animation: isListening ? 'mic-pulse 1.2s ease-in-out infinite' : 'none',
        }}
      >
        {isListening ? '⏹️' : '🎤'}
      </button>
    </>
  );
};
