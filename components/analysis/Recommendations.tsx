import React from 'react';
import { Card, CardHeader, CardContent } from '../ui/Card';
import { AnalysisResult } from '../../types';

interface RecommendationsProps {
  data: AnalysisResult['recommendations'];
  onRecommendationClick: (text: string) => void;
}

const HelpIcon: React.FC<{ className?: string }> = ({ className }) => (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className={className}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M9.879 7.519c1.171-1.025 3.071-1.025 4.242 0 1.172 1.025 1.172 2.687 0 3.712-.203.179-.43.326-.67.442-.745.361-1.45.999-1.45 1.827v.75M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Zm-9 5.25h.008v.008H12v-.008Z" />
    </svg>
);


const ExclamationIcon: React.FC<{ className?: string }> = ({ className }) => (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className={className}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126ZM12 15.75h.007v.008H12v-.008Z" />
    </svg>
);


export const Recommendations: React.FC<RecommendationsProps> = ({ data, onRecommendationClick }) => {
  return (
    <Card>
      <CardHeader>
        <div className="flex justify-between items-center">
            <h3 className="text-lg font-semibold text-sky-600">Recommendations</h3>
            <p className="text-sm text-slate-500">Click a recommendation to get step-by-step help.</p>
        </div>
      </CardHeader>
      <CardContent>
        <ul className="space-y-3">
          {data.map((rec) => (
            <li key={rec.id}>
                <button 
                    onClick={() => onRecommendationClick(rec.text)}
                    className="w-full flex items-start gap-3 p-3 bg-slate-50 border border-slate-200 rounded-md text-left hover:bg-sky-50 hover:border-sky-300 transition-all duration-200 group"
                >
                    <div className="flex-shrink-0 pt-0.5">
                        {rec.is_critical ? 
                            <ExclamationIcon className="w-6 h-6 text-red-500" /> :
                            <HelpIcon className="w-6 h-6 text-green-600" />
                        }
                    </div>
                    <div className="flex-1">
                        <p className="text-slate-800">{typeof rec.text === 'string' ? rec.text : JSON.stringify(rec.text)}</p>
                        {rec.is_critical && <span className="text-xs font-semibold text-red-600">CRITICAL PRIORITY</span>}
                    </div>
                    <div className="flex-shrink-0 self-center">
                        <span className="text-xs font-semibold text-sky-600 opacity-0 group-hover:opacity-100 transition-opacity">GET HELP</span>
                    </div>
                </button>
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  );
};
