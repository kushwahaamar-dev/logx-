import React, { useState } from 'react';
import { Button } from '../ui/Button';

interface ChatInputProps {
  onSendMessage: (message: string) => void;
  isLoading: boolean;
}

export const ChatInput: React.FC<ChatInputProps> = ({ onSendMessage, isLoading }) => {
  const [message, setMessage] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (message.trim() && !isLoading) {
      onSendMessage(message);
      setMessage('');
    }
  };

  return (
    <form onSubmit={handleSubmit} className="flex items-center gap-2 p-4 border-t border-slate-200">
      <textarea
        value={message}
        onChange={(e) => setMessage(e.target.value)}
        onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                handleSubmit(e);
            }
        }}
        placeholder="Ask a follow-up question..."
        className="flex-grow p-2 bg-slate-100 border border-slate-300 rounded-md focus:ring-2 focus:ring-sky-500 focus:outline-none resize-none"
        rows={1}
        disabled={isLoading}
      />
      <Button type="submit" isLoading={isLoading} disabled={!message.trim()}>
        Send
      </Button>
    </form>
  );
};
