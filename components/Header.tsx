
import React from 'react';

export const Header: React.FC = () => {
  return (
    <header className="p-4 border-b border-slate-200 bg-white/80 backdrop-blur-sm sticky top-0 z-10">
      <div className="container mx-auto flex items-center justify-between">
        <h1 className="text-2xl font-bold text-slate-900">
          log<span className="text-sky-500">X+</span>
        </h1>
        <p className="text-sm text-slate-500">AI-Powered Log Analysis</p>
      </div>
    </header>
  );
};
