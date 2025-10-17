import React, { useRef, useEffect, useState } from 'react';
import type { Message } from '../types';
import { playClickSound } from '../utils/soundEffects';

interface ChatInputProps {
  onSendMessage: (message: string) => void;
  isLoading: boolean;
  inputText: string;
  setInputText: (text: string) => void;
  isRecording: boolean;
  onMicClick: () => void;
  isSpeechSupported: boolean;
  onFileChange: (file: File | null) => void;
  attachedFile: File | null;
  onSettingsClick: () => void;
  editingMessage: Message | null;
  onCancelEdit: () => void;
}

const ChatInput: React.FC<ChatInputProps> = ({
  onSendMessage,
  isLoading,
  inputText,
  setInputText,
  isRecording,
  onMicClick,
  isSpeechSupported,
  onFileChange,
  attachedFile,
  onSettingsClick,
  editingMessage,
  onCancelEdit,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const textInputRef = useRef<HTMLInputElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  useEffect(() => {
    if (editingMessage) {
      textInputRef.current?.focus();
    }
  }, [editingMessage]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        isMenuOpen &&
        menuRef.current &&
        !menuRef.current.contains(event.target as Node) &&
        menuButtonRef.current &&
        !menuButtonRef.current.contains(event.target as Node)
      ) {
        setIsMenuOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isMenuOpen]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if ((inputText.trim() || attachedFile) && !isLoading) {
      onSendMessage(inputText.trim());
      if (!editingMessage) {
        setInputText('');
      }
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      onFileChange(file);
    }
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleAttachClick = () => {
    playClickSound();
    setIsMenuOpen(false);
    fileInputRef.current?.click();
  };
  
  const handleRemoveFileClick = () => {
    playClickSound();
    onFileChange(null);
  }

  const handleCancelEditClick = () => {
    playClickSound();
    onCancelEdit();
  }
  
  const handleSettingsClick = () => {
    playClickSound();
    setIsMenuOpen(false);
    onSettingsClick();
  }

  return (
    <div className="pl-2 pr-4 py-2 bg-gray-800 border-t border-gray-700 flex-shrink-0">
      {editingMessage && (
        <div className="flex items-center justify-between bg-gray-700 p-2 rounded-t-lg text-sm mb-2 animate-fade-in">
            <div className="flex items-center space-x-2 text-gray-200 truncate">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 flex-shrink-0 text-sky-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.5L16.732 3.732z" />
                </svg>
                <span className="truncate font-medium">Editing message</span>
            </div>
            <button onClick={handleCancelEditClick} title="Cancel edit" className="text-gray-300 hover:text-white text-xs font-semibold py-1 px-3 rounded-full hover:bg-gray-600">
                Cancel
            </button>
        </div>
      )}
      {attachedFile && !editingMessage && (
        <div className="flex items-center justify-between bg-gray-700 p-2 rounded-t-lg text-sm mb-2 animate-fade-in">
            <div className="flex items-center space-x-2 text-gray-200 truncate">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15.172 7l-6.586 6.586a2 2 0 102.828 2.828l6.414-6.586a4 4 0 00-5.656-5.656l-6.415 6.585a6 6 0 108.486 8.486L20.5 13" />
                </svg>
                <span className="truncate">{attachedFile.name}</span>
            </div>
            <button onClick={handleRemoveFileClick} title="Remove attached file" className="text-gray-400 hover:text-white p-1 rounded-full hover:bg-gray-600">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
                </svg>
            </button>
        </div>
      )}
      <form onSubmit={handleSubmit} className="relative">
        {isMenuOpen && (
          <div 
            ref={menuRef} 
            onMouseLeave={() => setIsMenuOpen(false)}
            className="absolute bottom-full mb-2 w-56 bg-gray-700 rounded-lg shadow-xl border border-gray-600 z-10 animate-fade-in p-2 space-y-1"
          >
            <button
              type="button"
              onClick={handleAttachClick}
              disabled={isLoading || isRecording || !!editingMessage}
              className="w-full flex items-center space-x-3 text-left p-2 rounded-md hover:bg-gray-600 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:bg-transparent"
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-gray-300" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15.172 7l-6.586 6.586a2 2 0 102.828 2.828l6.414-6.586a4 4 0 00-5.656-5.656l-6.415 6.585a6 6 0 108.486 8.486L20.5 13" />
              </svg>
              <span className="text-sm font-medium">Attach a file</span>
            </button>
            {isSpeechSupported && (
              <button
                type="button"
                onClick={handleSettingsClick}
                disabled={isLoading || isRecording || !!editingMessage}
                className="w-full flex items-center space-x-3 text-left p-2 rounded-md hover:bg-gray-600 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:bg-transparent"
              >
                 <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-gray-300" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                </svg>
                <span className="text-sm font-medium">Voice settings</span>
              </button>
            )}
          </div>
        )}
        <div className="flex items-center space-x-2">
          <input 
            type="file" 
            ref={fileInputRef} 
            onChange={handleFileSelect} 
            className="hidden" 
            accept=".pdf,.docx,.png,.jpg,.jpeg"
            disabled={!!editingMessage}
          />
          <button
            ref={menuButtonRef}
            type="button"
            onClick={() => setIsMenuOpen(prev => !prev)}
            title="More options"
            className="text-white rounded-full p-3 transition-colors flex-shrink-0 bg-gray-600 hover:bg-gray-700 disabled:bg-gray-700 disabled:text-gray-500 disabled:cursor-not-allowed"
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 5v.01M12 12v.01M12 19v.01M12 6a1 1 0 110-2 1 1 0 010 2zm0 7a1 1 0 110-2 1 1 0 010 2zm0 7a1 1 0 110-2 1 1 0 010 2z" />
            </svg>
          </button>
          <input
            ref={textInputRef}
            type="text"
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            placeholder={
              isLoading
                ? 'FinPersona is thinking...'
                : isRecording
                ? 'Listening...'
                : editingMessage
                ? 'Edit your message...'
                : attachedFile ? 'Add a comment about the file...' : 'Type your message...'
            }
            disabled={isLoading || isRecording}
            className="flex-1 bg-gray-700 border border-gray-600 rounded-full py-3 px-4 min-w-0 text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-sky-500 transition-shadow"
          />
          {isSpeechSupported && (
            <button
              type="button"
              onClick={onMicClick}
              disabled={isLoading || !!attachedFile || !!editingMessage}
              title={isRecording ? 'Stop listening' : 'Listen with microphone'}
              className={`text-white rounded-full p-3 transition-colors flex-shrink-0 ${
                isRecording
                  ? 'bg-red-500 hover:bg-red-600 animate-pulse'
                  : 'bg-gray-600 hover:bg-gray-700'
              } disabled:bg-gray-700 disabled:text-gray-500 disabled:cursor-not-allowed`}
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                className="h-6 w-6"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z"
                />
              </svg>
            </button>
          )}
          <button
            type="submit"
            title={editingMessage ? "Save changes" : "Send message"}
            disabled={isLoading || (!inputText.trim() && !attachedFile)}
            className="bg-sky-500 text-white rounded-full p-3 hover:bg-sky-600 disabled:bg-gray-600 disabled:cursor-not-allowed transition-colors flex-shrink-0"
          >
            {editingMessage ? (
              <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7" />
              </svg>
            ) : (
              <svg
                xmlns="http://www.w3.org/2000/svg"
                className="h-6 w-6"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M5 10l7-7m0 0l7 7m-7-7v18"
                />
              </svg>
            )}
          </button>
        </div>
      </form>
    </div>
  );
};

export default ChatInput;