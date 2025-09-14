
import React from 'react';
import { Card, CardHeader, CardContent } from '../ui/Card';

interface SummaryProps {
  text: string;
}

export const Summary: React.FC<SummaryProps> = ({ text }) => {
  return (
    <Card>
      <CardHeader>
        <h3 className="text-lg font-semibold text-sky-600">Analysis Summary</h3>
      </CardHeader>
      <CardContent>
        <p className="text-slate-700">{typeof text === 'string' ? text : JSON.stringify(text)}</p>
      </CardContent>
    </Card>
  );
};
