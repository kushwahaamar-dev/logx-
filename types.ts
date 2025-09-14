export interface AnalysisResult {
  summary: string;
  root_cause_chain: {
    step: number;
    description: string;
    type: 'Event' | 'Process' | 'Condition' | 'RootCause';
  }[];
  error_breakdown: {
    category: string;
    count: number;
  }[];
  recommendations: {
    id: number;
    text: string;
    is_critical: boolean;
  }[];
}

export interface LogEntry {
  id: string;
  timestamp: string;
  logContent: string;
  analysisResult: AnalysisResult;
}

export interface Message {
  role: 'user' | 'model';
  text: string;
}
