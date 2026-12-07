import React, { ReactNode } from 'react';

interface CardSectionProps {
  children: ReactNode;
  className?: string;
}

export const Card: React.FC<CardSectionProps> = ({ children, className = '' }) => (
  <div className={`bg-white border border-slate-200 rounded-lg shadow-md ${className}`}>{children}</div>
);

export const CardHeader: React.FC<CardSectionProps> = ({ children, className = '' }) => (
  <div className={`p-4 border-b border-slate-200 ${className}`}>{children}</div>
);

export const CardContent: React.FC<CardSectionProps> = ({ children, className = '' }) => (
  <div className={`p-4 ${className}`}>{children}</div>
);
