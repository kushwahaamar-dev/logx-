import React, { useState, useRef } from 'react';
import { Button } from './ui/Button';
import { Card, CardContent } from './ui/Card';

interface LogInputProps {
  onAnalyze: (logContent: string) => void;
  isLoading: boolean;
  onClearHistory: () => void;
}

const sampleLog = `
[2024-08-15 10:00:01] INFO: User 'admin' logged in successfully.
[2024-08-15 10:00:05] INFO: Starting data processing job ID: 12345.
[2024-08-15 10:00:10] WARN: Database connection pool is reaching its limit. Current connections: 95/100.
[2024-08-15 10:00:15] ERROR: Failed to connect to database 'orders_db' at host 'db.prod.internal'. Reason: Connection timed out after 5000ms.
[2024-08-15 10:00:15] INFO: Retrying database connection... (Attempt 1/3)
[2024-08-15 10:00:21] ERROR: Failed to connect to database 'orders_db' at host 'db.prod.internal'. Reason: Connection timed out after 5000ms.
[2024-08-15 10:00:21] INFO: Retrying database connection... (Attempt 2/3)
[2024-08-15 10:00:27] ERROR: Failed to connect to database 'orders_db' at host 'db.prod.internal'. Reason: Connection timed out after 5000ms.
[2024-08-15 10:00:27] CRITICAL: Job ID: 12345 failed after 3 connection attempts. Could not process critical order data.
[2024-08-15 10:00:30] ERROR: API endpoint /api/v1/data failed with status 503.
[2024-08-15 10:00:32] INFO: Re-queueing job ID: 12345 for later execution.
`;


export const LogInput: React.FC<LogInputProps> = ({ onAnalyze, isLoading, onClearHistory }) => {
  const [logContent, setLogContent] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (e) => {
        setLogContent(e.target?.result as string);
      };
      reader.readAsText(file);
    }
  };

  const handleAnalyzeClick = () => {
    if (logContent.trim()) {
      onAnalyze(logContent);
    }
  };

  const handleLoadSample = () => {
    setLogContent(sampleLog.trim());
  };
  
  const handleClearHistory = () => {
    if (window.confirm("Are you sure you want to delete all saved log analysis history? This cannot be undone.")) {
      onClearHistory();
      window.alert("Log history cleared.");
    }
  };

  return (
    <Card className="w-full">
      <CardContent className="space-y-4">
        <textarea
          value={logContent}
          onChange={(e) => setLogContent(e.target.value)}
          placeholder="Paste your logs here or upload a .log file"
          className="w-full h-64 p-3 bg-slate-50 border border-slate-300 rounded-md focus:ring-2 focus:ring-sky-500 focus:outline-none font-mono text-sm text-slate-800"
          disabled={isLoading}
        />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <Button onClick={handleAnalyzeClick} isLoading={isLoading} disabled={!logContent.trim()} className="lg:col-span-2">
            Analyze Logs
          </Button>
          <input
            type="file"
            accept=".log"
            ref={fileInputRef}
            onChange={handleFileChange}
            className="hidden"
          />
          <Button onClick={() => fileInputRef.current?.click()} variant="secondary" disabled={isLoading}>
            Upload .log File
          </Button>
           <Button onClick={handleLoadSample} variant="secondary" disabled={isLoading}>
            Load Sample
          </Button>
        </div>
         <div className="pt-2 text-center">
            <Button onClick={handleClearHistory} variant="secondary" disabled={isLoading} className="text-xs !py-1 !px-3 bg-red-50 text-red-700 border-red-200 hover:bg-red-100">
                Clear Analysis History
            </Button>
        </div>
      </CardContent>
    </Card>
  );
};
