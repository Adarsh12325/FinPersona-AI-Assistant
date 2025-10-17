import React from 'react';
import type { Message } from '../types';
import { Sender } from '../types';
import { playClickSound } from '../utils/soundEffects';

interface ChatMessageProps {
  message: Message;
  onEdit: (message: Message) => void;
  isEditable: boolean;
  onViewDocument: (filename: string) => void;
  onDownloadDocument: (filename:string) => void;
}

interface FileSuggestionProps {
  filename: string;
  onView: (filename: string) => void;
  onDownload: (filename: string) => void;
}

const FileSuggestion: React.FC<FileSuggestionProps> = ({ filename, onView, onDownload }) => (
  <div className="bg-gray-600 rounded-lg p-3 my-2 flex items-center gap-3 border border-gray-500 hover:bg-gray-500/50 transition-colors">
    <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-gray-300 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
    </svg>
    <div className="flex-1 min-w-0">
      <p className="font-medium text-sm text-white truncate">{filename}</p>
      <p className="text-xs text-gray-300">Document</p>
    </div>
    <div className="flex items-center space-x-2 flex-shrink-0">
       <button onClick={() => onView(filename)} className="bg-gray-700 hover:bg-gray-800 text-white text-xs font-bold py-1 px-3 rounded-md transition-colors">
        View
      </button>
      <button onClick={() => onDownload(filename)} className="bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold py-1 px-3 rounded-md transition-colors">
        Download
      </button>
    </div>
  </div>
);

const VideoSuggestion: React.FC<{ title: string }> = ({ title }) => {
  const handleWatchClick = () => {
    playClickSound();
    const youtubeSearchUrl = `https://www.youtube.com/results?search_query=${encodeURIComponent(title)}`;
    window.open(youtubeSearchUrl, '_blank', 'noopener,noreferrer');
  };

  return (
    <div className="bg-gray-600 rounded-lg p-3 my-2 flex items-center gap-3 border border-gray-500 hover:bg-gray-500/50 transition-colors">
      <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-gray-300 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
      </svg>
      <div className="flex-1 min-w-0">
        <p className="font-medium text-sm text-white truncate">{title}</p>
        <p className="text-xs text-gray-300">Video</p>
      </div>
      <button onClick={handleWatchClick} className="bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold py-1 px-3 rounded-md transition-colors flex-shrink-0">
        Watch
      </button>
    </div>
  );
};


const parseMessageContent = (text: string, onViewDocument: (filename: string) => void, onDownloadDocument: (filename: string) => void) => {
  const regex = /\[(file|video): (.*?)\]/g;
  const parts = text.split(regex);
  const elements: React.ReactNode[] = [];

  // The split results in an array where every 3 items are [text, type, content]
  for (let i = 0; i < parts.length; i += 3) {
    const plainText = parts[i];
    const type = parts[i + 1];
    const content = parts[i + 2];

    if (plainText) {
      elements.push(
        ...plainText.split('\n').map((line, index, arr) => (
          <React.Fragment key={`${i}-text-${index}`}>
            {line}
            {index < arr.length - 1 && <br />}
          </React.Fragment>
        ))
      );
    }

    if (type && content) {
      if (type === 'file') {
        elements.push(<FileSuggestion key={`${i}-file`} filename={content} onView={onViewDocument} onDownload={onDownloadDocument} />);
      } else if (type === 'video') {
        elements.push(<VideoSuggestion key={`${i}-video`} title={content} />);
      }
    }
  }

  return elements.length > 0 ? elements : text;
};


const ChatMessage: React.FC<ChatMessageProps> = ({ message, onEdit, isEditable, onViewDocument, onDownloadDocument }) => {
  const isAI = message.sender === Sender.AI;
  const isUser = message.sender === Sender.USER;

  return (
    <div className={`flex w-full ${isAI ? 'justify-start' : 'justify-end'} mb-4 group items-center`}>
       {isUser && isEditable && !message.file && (
        <button
          onClick={() => onEdit(message)}
          title="Edit message"
          className="mr-2 p-2 text-gray-500 rounded-full hover:bg-gray-700 hover:text-white opacity-0 group-hover:opacity-100 focus:opacity-100 transition-opacity"
        >
          <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.5L16.732 3.732z" />
          </svg>
        </button>
      )}
      <div
        className={`rounded-lg px-4 py-3 max-w-lg ${
          isAI
            ? 'bg-gray-700 text-white'
            : 'bg-sky-500 text-white'
        }`}
      >
        {isUser && message.file && (
          <div className="flex items-center space-x-2 border-b border-sky-400 pb-2 mb-2 text-xs">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15.172 7l-6.586 6.586a2 2 0 102.828 2.828l6.414-6.586a4 4 0 00-5.656-5.656l-6.415 6.585a6 6 0 108.486 8.486L20.5 13" />
              </svg>
              <span className="font-medium truncate">{message.file.name}</span>
          </div>
        )}
        <div className="text-sm leading-relaxed">{parseMessageContent(message.text, onViewDocument, onDownloadDocument)}</div>
         {message.isEdited && <span className="text-xs text-sky-200 ml-1">(edited)</span>}
      </div>
    </div>
  );
};

export default ChatMessage;