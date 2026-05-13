import React from 'react';
import { Mic, MicOff } from 'lucide-react';
import { cn } from '../lib/utils';

interface VoiceInputButtonProps {
  onTranscription: (text: string) => void;
  className?: string;
  size?: number;
}

export const VoiceInputButton: React.FC<VoiceInputButtonProps> = ({ 
  onTranscription, 
  className,
  size = 20 
}) => {
  const [isListening, setIsListening] = React.useState(false);
  const recognitionRef = React.useRef<any>(null);

  React.useEffect(() => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (SpeechRecognition) {
      recognitionRef.current = new SpeechRecognition();
      recognitionRef.current.continuous = false;
      recognitionRef.current.interimResults = false;
      recognitionRef.current.lang = 'en-US';

      recognitionRef.current.onresult = (event: any) => {
        const transcript = event.results[0][0].transcript;
        onTranscription(transcript);
        setIsListening(false);
      };

      recognitionRef.current.onerror = () => setIsListening(false);
      recognitionRef.current.onend = () => setIsListening(false);
    }
  }, [onTranscription]);

  const toggleListening = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    
    if (isListening) {
      recognitionRef.current?.stop();
    } else {
      try {
        recognitionRef.current?.start();
        setIsListening(true);
      } catch (err) {
        console.error("Speech recognition start failed", err);
      }
    }
  };

  if (!((window as any).SpeechRecognition || (window as any).webkitSpeechRecognition)) {
    return null;
  }

  return (
    <button
      onClick={toggleListening}
      className={cn(
        "p-2 rounded-xl transition-all",
        isListening 
          ? "bg-red-100 text-red-500 animate-pulse shadow-inner" 
          : "text-gray-400 hover:bg-gray-100 hover:text-orange-500",
        className
      )}
      title={isListening ? "Stop listening" : "Start voice input"}
    >
      {isListening ? <MicOff size={size} /> : <Mic size={size} />}
    </button>
  );
};
