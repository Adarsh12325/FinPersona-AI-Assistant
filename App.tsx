import React, { useState, useEffect, useRef, useCallback } from 'react';
import type { Chat, Part, Content } from '@google/genai';
import { GoogleGenAI } from '@google/genai';
import ChatMessage from './components/ChatMessage';
import ChatInput from './components/ChatInput';
import { SYSTEM_INSTRUCTION } from './constants';
import type { Message } from './types';
import { Sender } from './types';
import { playSendSound, playReceiveSound, playClickSound } from './utils/soundEffects';
import SettingsModal from './components/SettingsModal';
import { generateDocumentContent } from './utils/documentGenerator';
import DocumentViewerModal from './components/DocumentViewerModal';


// FIX: Add type definitions for the Web Speech API to resolve "Cannot find name 'SpeechRecognition'" errors.
interface SpeechRecognitionAlternative {
  readonly transcript: string;
  readonly confidence: number;
}

interface SpeechRecognitionResult {
  readonly isFinal: boolean;
  readonly length: number;
  item(index: number): SpeechRecognitionAlternative;
  [index: number]: SpeechRecognitionAlternative;
}

interface SpeechRecognitionResultList {
  readonly length: number;
  item(index: number): SpeechRecognitionResult;
  [index: number]: SpeechRecognitionResult;
}

interface SpeechRecognitionEvent extends Event {
  readonly resultIndex: number;
  readonly results: SpeechRecognitionResultList;
}

interface SpeechRecognitionErrorEvent extends Event {
  readonly error: string;
  readonly message: string;
}

interface SpeechRecognition extends EventTarget {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onstart: ((this: SpeechRecognition, ev: Event) => any) | null;
  onresult: ((this: SpeechRecognition, ev: SpeechRecognitionEvent) => any) | null;
  onend: ((this: SpeechRecognition, ev: Event) => any) | null;
  onerror: ((this: SpeechRecognition, ev: SpeechRecognitionErrorEvent) => any) | null;
  start(): void;
  stop(): void;
}

interface SpeechRecognitionStatic {
  new (): SpeechRecognition;
}


// Extend window interface for SpeechRecognition
declare global {
  interface Window {
    SpeechRecognition: SpeechRecognitionStatic;
    webkitSpeechRecognition: SpeechRecognitionStatic;
  }
}

const initialMessages: Message[] = [
    {
        id: '1',
        sender: Sender.AI,
        text: 'Hi there! 👋 I’m FinPersona — your smart finance and lifestyle assistant. I’ll ask a few quick questions to understand your background and help you manage your money and spending better!\n\nCan I know your name?',
    },
];

const App: React.FC = () => {
  const [messages, setMessages] = useState<Message[]>(initialMessages);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [inputText, setInputText] = useState('');
  const [isRecording, setIsRecording] = useState(false);
  const [isSpeechSupported, setIsSpeechSupported] = useState(false);
  const [attachedFile, setAttachedFile] = useState<File | null>(null);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [recognitionLang, setRecognitionLang] = useState('en-US');
  const [useInterimResults, setUseInterimResults] = useState(true);
  const [editingMessage, setEditingMessage] = useState<Message | null>(null);
  const [viewerContent, setViewerContent] = useState<{filename: string, content: string} | null>(null);

  const chatSessionRef = useRef<Chat | null>(null);
  const chatContainerRef = useRef<HTMLDivElement>(null);
  const recognitionRef = useRef<SpeechRecognition | null>(null);
  const finalTranscriptRef = useRef<string>('');
  const hasPlayedReceiveSoundRef = useRef<boolean>(false);

  const resetChat = useCallback(() => {
    playClickSound();
    setMessages(initialMessages);
    setIsLoading(false);
    setInputText('');
    setAttachedFile(null);
    setEditingMessage(null);
    if (recognitionRef.current && isRecording) {
        recognitionRef.current.stop();
    }
    
    try {
        if (!process.env.API_KEY) {
            throw new Error("API key not found");
        }
        const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
        chatSessionRef.current = ai.chats.create({
            model: 'gemini-2.5-flash',
            config: {
                systemInstruction: SYSTEM_INSTRUCTION,
            },
        });
    } catch (error) {
        console.error("Failed to initialize chat:", error);
        setMessages([{
            id: 'error-msg',
            sender: Sender.SYSTEM,
            text: 'Could not connect to FinPersona. Please check your API key and refresh the page.',
        }]);
    }
  }, [isRecording]);

  // Initialize and Reset
  useEffect(() => {
    // This effect now only runs once on mount to initialize the chat.
    // resetChat is called via the button.
    try {
        if (!process.env.API_KEY) {
            throw new Error("API key not found");
        }
        const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
        chatSessionRef.current = ai.chats.create({
            model: 'gemini-2.5-flash',
            config: {
                systemInstruction: SYSTEM_INSTRUCTION,
            },
        });
    } catch (error) {
        console.error("Failed to initialize chat:", error);
        setMessages([{
            id: 'error-msg',
            sender: Sender.SYSTEM,
            text: 'Could not connect to FinPersona. Please check your API key and refresh the page.',
        }]);
    }
  }, []);

  // Speech Recognition Setup
  useEffect(() => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (SpeechRecognition) {
      setIsSpeechSupported(true);
      const recognition = new SpeechRecognition();
      recognition.continuous = true;
      recognition.interimResults = useInterimResults;
      recognition.lang = recognitionLang;
  
      recognition.onstart = () => setIsRecording(true);
      recognition.onend = () => setIsRecording(false);
      recognition.onerror = (event) => {
        console.error("Speech recognition error:", event.error);
        if (event.error === 'network') {
          const errorMessage: Message = {
            id: Date.now().toString() + '-speech-error',
            sender: Sender.SYSTEM,
            text: "🎤 Speech recognition failed. Please check your internet connection and try again.",
          };
          setMessages(prev => [...prev, errorMessage]);
        }
        setIsRecording(false);
      };
  
      recognition.onresult = (event) => {
        let interimTranscript = '';
        finalTranscriptRef.current = ''; // Reset final transcript for this result event
        for (let i = event.resultIndex; i < event.results.length; ++i) {
          if (event.results[i].isFinal) {
            finalTranscriptRef.current += event.results[i][0].transcript;
          } else if (useInterimResults) {
            interimTranscript += event.results[i][0].transcript;
          }
        }
        setInputText(finalTranscriptRef.current + interimTranscript);
      };
      recognitionRef.current = recognition;
    } else {
      console.warn("Speech Recognition not supported in this browser.");
      setIsSpeechSupported(false);
    }
    // This effect should re-run when settings change
  }, [recognitionLang, useInterimResults]);
  
  // Scroll to bottom on new messages
  useEffect(() => {
    if (chatContainerRef.current) {
      chatContainerRef.current.scrollTop = chatContainerRef.current.scrollHeight;
    }
  }, [messages]);

  const handleMicClick = () => {
    playClickSound();
    const recognition = recognitionRef.current;
    if (!recognition || attachedFile) return;

    if (isRecording) {
      recognition.stop();
    } else {
      finalTranscriptRef.current = '';
      setInputText('');
      recognition.start();
    }
  };

  const handleStartEdit = (messageToEdit: Message) => {
    if (isLoading) return; // Don't allow editing while AI is thinking
    setEditingMessage(messageToEdit);
    setInputText(messageToEdit.text);
  };

  const handleCancelEdit = () => {
    setEditingMessage(null);
    setInputText('');
  };

  const fileToBase64 = (file: File): Promise<string> =>
    new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.readAsDataURL(file);
        reader.onload = () => resolve((reader.result as string).split(',')[1]);
        reader.onerror = (error) => reject(error);
    });

  const handleSendMessage = async (userInput: string) => {
    if (!userInput.trim() && !attachedFile && !editingMessage) return;
    
    playSendSound();
    setIsLoading(true);

    // Handle message EDITING logic
    if (editingMessage) {
        const messageIndex = messages.findIndex(m => m.id === editingMessage.id);
        if (messageIndex === -1 || (messages[messageIndex].text === userInput.trim() && !attachedFile)) {
            handleCancelEdit();
            setIsLoading(false);
            return;
        }

        const truncatedMessages = messages.slice(0, messageIndex);
        const updatedMessage: Message = {
            ...messages[messageIndex],
            text: userInput.trim(),
            isEdited: true,
        };
        setMessages([...truncatedMessages, updatedMessage]);
        handleCancelEdit();

        // FIX: Rebuild history correctly for the API.
        // It must start with a user message and alternate between user and model.
        const firstUserIndex = truncatedMessages.findIndex(m => m.sender === Sender.USER);
        let validHistoryMessages: Message[] = [];
        if (firstUserIndex !== -1) {
            validHistoryMessages = truncatedMessages.slice(firstUserIndex);
        }

        // The history must be an even number of messages (user, model, user, model...)
        if (validHistoryMessages.length % 2 !== 0) {
            validHistoryMessages.pop();
        }

        const historyForAI: Content[] = validHistoryMessages
          .filter(msg => msg.sender === Sender.USER || msg.sender === Sender.AI)
          .map(msg => ({
              role: msg.sender === Sender.USER ? 'user' : 'model',
              // This logic doesn't handle files in history, which is a limitation of not storing file content.
              parts: [{ text: msg.text }] 
          }));

        try {
            if (!process.env.API_KEY) throw new Error("API key not found");
            const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
            chatSessionRef.current = ai.chats.create({
                model: 'gemini-2.5-flash',
                config: { systemInstruction: SYSTEM_INSTRUCTION },
                history: historyForAI,
            });

            // Now, send the updated message to get a new response
            await streamAIResponse(userInput.trim());
        } catch (error) {
            handleApiError(error);
        } finally {
            setIsLoading(false);
        }
        return;
    }

    // Handle sending a NEW message
    const userMessage: Message = {
      id: Date.now().toString(),
      sender: Sender.USER,
      text: userInput,
      file: attachedFile ? { name: attachedFile.name, type: attachedFile.type } : undefined,
    };
    setMessages(prev => [...prev, userMessage]);

    const fileToSend = attachedFile;
    setAttachedFile(null); // Clear file from input after adding to messages

    try {
        const parts: Part[] = [{ text: userInput }];
        if (fileToSend) {
            const base64Data = await fileToBase64(fileToSend);
            parts.push({
                inlineData: { mimeType: fileToSend.type, data: base64Data }
            });
        }
        await streamAIResponse(parts);
    } catch(error) {
        handleApiError(error);
    } finally {
        setIsLoading(false);
    }
  };

  const streamAIResponse = async (messageToSend: string | Part[]) => {
    if (!chatSessionRef.current) {
        console.error("Chat session not initialized.");
        handleApiError(new Error("Chat session not initialized."));
        return;
    }

    const stream = await chatSessionRef.current.sendMessageStream({ message: messageToSend });
    
    let aiResponseText = "";
    const streamedMessageId = Date.now().toString() + '-ai-stream';

    setMessages(prev => [...prev, {
      id: streamedMessageId,
      sender: Sender.AI,
      text: "",
    }]);
    
    hasPlayedReceiveSoundRef.current = false;

    for await (const chunk of stream) {
      if (!hasPlayedReceiveSoundRef.current) {
        playReceiveSound();
        hasPlayedReceiveSoundRef.current = true;
      }
      aiResponseText += chunk.text ?? '';
      setMessages(prev => prev.map(msg => 
          msg.id === streamedMessageId ? {...msg, text: aiResponseText} : msg
      ));
    }
    
    setMessages(prev => prev.map(msg => 
      msg.id === streamedMessageId ? {...msg, text: aiResponseText || " "} : msg
    ));
  };
  
  const handleApiError = (error: unknown) => {
    console.error("API Error:", error);
    const errorMessage: Message = {
      id: Date.now().toString() + '-error',
      sender: Sender.AI,
      text: "I'm having a little trouble thinking right now. Please try again in a moment.",
    };
    setMessages(prev => {
      const newMessages = [...prev];
      const lastMessage = newMessages[newMessages.length - 1];
      if (lastMessage && lastMessage.id.endsWith('-ai-stream')) {
          return [...newMessages.slice(0, -1), errorMessage];
      }
      return [...newMessages, errorMessage];
    });
  }

  const handleViewDocument = (filename: string) => {
    playClickSound();
    const content = generateDocumentContent(filename);
    setViewerContent({ filename, content });
  };

  const handleDownloadDocument = (filename: string) => {
    playClickSound();
    const content = generateDocumentContent(filename);
    
    // FIX: Ensure the downloaded file has the correct .csv extension,
    // as the content is generated in CSV format. This resolves the
    // "invalid format" error in Excel when opening the file.
    const baseFilename = filename.substring(0, filename.lastIndexOf('.')) || filename;
    const downloadFilename = `${baseFilename}.csv`;
    
    const blob = new Blob([content], { type: 'text/csv;charset=utf-8;' });
    
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    
    link.href = url;
    link.style.display = 'none';
    link.download = downloadFilename;
    
    document.body.appendChild(link);
    link.click();
    
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };
  
  const loadingAnimationStyle = `
      @keyframes fade-in { 0% { opacity: 0; transform: translateY(-10px); } 100% { opacity: 1; transform: translateY(0); } }
      .animate-fade-in { animation: fade-in 0.3s ease-out; }
      .dot { display: inline-block; width: 6px; height: 6px; border-radius: 50%; background-color: currentColor; margin: 0 2px; }
      .dot-1 { animation: loading-bounce 1.4s infinite ease-in-out both; animation-delay: -0.32s; }
      .dot-2 { animation: loading-bounce 1.4s infinite ease-in-out both; animation-delay: -0.16s; }
      .dot-3 { animation: loading-bounce 1.4s infinite ease-in-out both; }
      @keyframes loading-bounce { 0%, 80%, 100% { transform: scale(0); } 40% { transform: scale(1.0); } }
    `;

  return (
    <div className="flex flex-col h-full bg-gray-900 text-white font-sans">
      <style>{loadingAnimationStyle}</style>
      <header className="bg-gray-800 p-4 border-b border-gray-700 shadow-lg flex items-center justify-between flex-shrink-0">
        <div className="flex items-center space-x-3">
            <div className="p-2 bg-sky-500 rounded-full">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 9V7a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2m2 4h10a2 2 0 002-2v-6a2 2 0 00-2-2H9a2 2 0 00-2 2v6a2 2 0 002 2zm7-5a2 2 0 11-4 0 2 2 0 014 0z" />
                </svg>
            </div>
            <h1 className="text-xl font-bold text-gray-100">FinPersona AI</h1>
        </div>
        <button onClick={resetChat} title="Reset Conversation" className="text-gray-400 hover:text-white transition-colors p-2 rounded-full hover:bg-gray-700">
          <span className="material-symbols-outlined" style={{ fontSize: '32px', color: 'rgb(14 165 233 / var(--tw-bg-opacity, 1))', cursor: 'pointer' }}>
            refresh
          </span>
        </button>
      </header>

      <main ref={chatContainerRef} className="flex-1 overflow-y-auto p-6 space-y-4">
        {messages.map((msg) => 
            msg.sender === Sender.SYSTEM ? (
                <div key={msg.id} className="text-center text-gray-500 text-sm italic py-2">
                    {msg.text}
                </div>
            ) : (
                <ChatMessage 
                  key={msg.id} 
                  message={msg} 
                  onEdit={handleStartEdit} 
                  isEditable={!isLoading}
                  onViewDocument={handleViewDocument}
                  onDownloadDocument={handleDownloadDocument}
                />
            )
        )}
        {isLoading && (
           <div className="flex justify-start mb-4">
             <div className="rounded-lg px-4 py-3 max-w-lg bg-gray-700 text-white">
                <div className="flex items-center space-x-1 text-sm">
                    <span>Thinking</span>
                    <span className="dot dot-1"></span>
                    <span className="dot dot-2"></span>
                    <span className="dot dot-3"></span>
                </div>
             </div>
           </div>
        )}
      </main>
      
      <ChatInput
        onSendMessage={handleSendMessage}
        isLoading={isLoading}
        inputText={inputText}
        setInputText={setInputText}
        isRecording={isRecording}
        onMicClick={handleMicClick}
        isSpeechSupported={isSpeechSupported}
        attachedFile={attachedFile}
        onFileChange={setAttachedFile}
        onSettingsClick={() => setIsSettingsOpen(true)}
        editingMessage={editingMessage}
        onCancelEdit={handleCancelEdit}
      />

      <DocumentViewerModal
        isOpen={!!viewerContent}
        onClose={() => setViewerContent(null)}
        filename={viewerContent?.filename || ''}
        content={viewerContent?.content || ''}
      />

      <SettingsModal
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
        currentLang={recognitionLang}
        onLangChange={setRecognitionLang}
        useInterimResults={useInterimResults}
        onInterimResultsChange={setUseInterimResults}
      />
    </div>
  );
};

export default App;