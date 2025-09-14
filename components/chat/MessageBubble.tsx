import React from 'react';
import { Message } from '../../types';

interface MessageBubbleProps {
  message: Message;
}

export const MessageBubble: React.FC<MessageBubbleProps> = ({ message }) => {
  const isModel = message.role === 'model';
  return (
    <div className={`flex ${isModel ? 'justify-start' : 'justify-end'}`}>
      <div
        className={`max-w-xl lg:max-w-2xl px-4 py-2 rounded-lg ${
          isModel ? 'bg-slate-100 text-slate-800' : 'bg-sky-500 text-white'
        }`}
      >
        <pre className="whitespace-pre-wrap font-sans">{message.text}</pre>
      </div>
    </div>
  );
};
