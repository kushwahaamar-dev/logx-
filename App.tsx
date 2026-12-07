import React, { useState } from 'react';
import { Header } from './components/Header';
import { LogInput } from './components/LogInput';
import { AnalysisDisplay } from './components/AnalysisDisplay';
import { ChatModal } from './components/chat/ChatModal';
import { AnalysisResult, Message } from './types';
import { analyzeLogs, continueChatStream } from './services/geminiService';
import { findRelevantContext, saveLogEntry, clearLogHistory } from './services/vectorDBService';

const App: React.FC = () => {
  const [analysisResult, setAnalysisResult] = useState<AnalysisResult | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [isChatOpen, setIsChatOpen] = useState(false);
  const [chatMessages, setChatMessages] = useState<Message[]>([]);
  const [isChatLoading, setIsChatLoading] = useState(false);

  const handleAnalyze = async (logContent: string) => {
    setIsLoading(true);
    setError(null);
    setAnalysisResult(null);
    try {
      const context = findRelevantContext(logContent);
      const result = await analyzeLogs(logContent, context);
      setAnalysisResult(result);
      saveLogEntry(logContent, result);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'An unknown error occurred.');
    } finally {
      setIsLoading(false);
    }
  };

  const streamChatReply = async (baseMessages: Message[], contextQuery: string, fallbackError: string) => {
    setIsChatLoading(true);
    setChatMessages([...baseMessages, { role: 'model', text: '▌' }]);

    try {
      const context = findRelevantContext(contextQuery);
      let fullResponse = '';
      for await (const chunk of continueChatStream(baseMessages, context)) {
        fullResponse += chunk;
        setChatMessages([...baseMessages, { role: 'model', text: fullResponse + '▌' }]);
      }
      setChatMessages([...baseMessages, { role: 'model', text: fullResponse }]);
    } catch (e) {
      console.error('Chat error:', e);
      setChatMessages([...baseMessages, { role: 'model', text: fallbackError }]);
    } finally {
      setIsChatLoading(false);
    }
  };

  const handleStartChat = async (recommendationText: string) => {
    if (!analysisResult) return;
    setIsChatOpen(true);
    const initialMessages: Message[] = [{
      role: 'user',
      text: `I need help resolving an issue. The summary of the issue is: "${analysisResult.summary}". The specific recommendation I want to work on is: "${recommendationText}". Please provide step-by-step guidance. Start by asking me a clarifying question or suggesting the very first action to take.`,
    }];
    await streamChatReply(
      initialMessages,
      recommendationText,
      "I'm sorry, I couldn't start the chat session. Please try again."
    );
  };

  const handleSendMessage = async (userMessage: string) => {
    const updatedMessages: Message[] = [...chatMessages, { role: 'user', text: userMessage }];
    await streamChatReply(
      updatedMessages,
      userMessage,
      'Sorry, I encountered an error. Please check the console and try again.'
    );
  };

  const handleCloseChat = () => {
    setIsChatOpen(false);
    setChatMessages([]);
  };

  return (
    <div className={`min-h-screen bg-white ${isChatOpen ? 'overflow-hidden' : ''}`}>
      <Header />
      <main className="container mx-auto p-4 md:p-6 space-y-6">
        <LogInput onAnalyze={handleAnalyze} isLoading={isLoading} onClearHistory={clearLogHistory} />

        {isLoading && (
          <div className="flex flex-col items-center justify-center p-12 bg-slate-50 border border-slate-200 rounded-lg">
            <svg className="animate-spin h-10 w-10 text-sky-500 mb-4" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
            </svg>
            <h2 className="text-xl font-semibold text-slate-800">Analyzing Logs...</h2>
            <p className="text-slate-500">The AI is processing your request and consulting past incidents. This may take a moment.</p>
          </div>
        )}

        {error && (
          <div className="p-4 bg-red-50 border border-red-200 rounded-lg text-center">
            <h3 className="font-semibold text-red-700">Analysis Failed</h3>
            <p className="text-red-600">{error}</p>
          </div>
        )}

        {analysisResult && <AnalysisDisplay result={analysisResult} onRecommendationClick={handleStartChat} />}
      </main>

      {isChatOpen && (
        <ChatModal
          messages={chatMessages}
          isLoading={isChatLoading}
          onSendMessage={handleSendMessage}
          onClose={handleCloseChat}
        />
      )}

      <footer className="text-center p-4 text-xs text-slate-500 border-t border-slate-200 mt-6 space-y-4">
        <div className="flex flex-col items-center justify-center gap-2">
          <svg className="h-8" viewBox="0 0 200 150" aria-hidden="true">
            <g>
              <path fill="#231F20" d="M0,0H200V40H140V150H60V40H0Z" />
              <path fill="#CC0000" d="M20,20H180V30H130V140H70V30H20Z" />
            </g>
          </svg>
          <p className="font-semibold">Trusted by 4 students at TTU</p>
        </div>
        <div className="space-y-1">
          <p>&copy; {new Date().getFullYear()} logX+. All rights reserved.</p>
        </div>
      </footer>
    </div>
  );
};

export default App;
