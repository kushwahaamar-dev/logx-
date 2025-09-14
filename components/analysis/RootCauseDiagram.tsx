
import React from 'react';
import { Card, CardHeader, CardContent } from '../ui/Card';
import { AnalysisResult } from '../../types';

interface RootCauseDiagramProps {
  data: AnalysisResult['root_cause_chain'];
}

// Icon components for different step types
const EventIcon = ({ className }: { className?: string }) => (
  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className={className}>
    <path strokeLinecap="round" strokeLinejoin="round" d="m3.75 13.5 10.5-11.25L12 10.5h8.25L9.75 21.75 12 13.5H3.75Z" />
  </svg>
);

const ProcessIcon = ({ className }: { className?: string }) => (
  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className={className}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M9.594 3.94c.09-.542.56-.94 1.11-.94h2.593c.55 0 1.02.398 1.11.94l.213 1.281c.063.374.313.686.645.87.074.04.147.083.22.127.324.196.72.257 1.075.124l1.217-.456a1.125 1.125 0 0 1 1.37.49l1.296 2.247a1.125 1.125 0 0 1-.26 1.431l-1.003.827c-.293.24-.438.613-.438.995s.145.755.438.995l1.003.827c.424.35.534.954.26 1.431l-1.296 2.247a1.125 1.125 0 0 1-1.37.49l-1.217-.456c-.355-.133-.75-.072-1.075.124a6.57 6.57 0 0 1-.22.127c-.332.183-.582.495-.645.87l-.213 1.281c-.09.543-.56.94-1.11.94h-2.593c-.55 0-1.02-.398-1.11-.94l-.213-1.281c-.063-.374-.313-.686-.645-.87a6.52 6.52 0 0 1-.22-.127c-.324-.196-.72-.257-1.075-.124l-1.217.456a1.125 1.125 0 0 1-1.37-.49l-1.296-2.247a1.125 1.125 0 0 1 .26-1.431l1.003-.827c.293-.24.438.613-.438.995s-.145-.755-.438-.995l-1.003-.827a1.125 1.125 0 0 1-.26-1.431l1.296-2.247a1.125 1.125 0 0 1 1.37-.49l1.217.456c.355.133.75.072 1.075-.124.073-.044.146-.087.22-.127.332-.183.582-.495.645-.87l.213-1.281Z" />
    <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z" />
  </svg>
);

const ConditionIcon = ({ className }: { className?: string }) => (
  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className={className}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M9.75 3.104v5.714a2.25 2.25 0 0 1-.659 1.591L5 14.5M9.75 3.104c.238.02.478.02.722 0v5.714a2.25 2.25 0 0 0 .659 1.591L14.89 16.5M18 18h-3.375m-3.375 0h-3.375m6.75 0C18 19.657 16.657 21 15 21s-3-1.343-3-3m0 0c0 1.657-1.343 3-3 3S6 19.657 6 18m6 0a3.001 3.001 0 0 0-2.092-2.882l.001-.001.001-.001L8.25 13.5M14.25 13.5l-2.525-1.516" />
  </svg>
);

const RootCauseIcon = ({ className }: { className?: string }) => (
  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className={className}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 5.25a3 3 0 0 1 3 3m3 0a6 6 0 0 1-7.029 5.912c-.563-.097-1.159.026-1.563.43L10.5 17.25H8.25v2.25H6v2.25H2.25v-2.818c0-.597.237-1.17.659-1.591l6.499-6.499c.404-.404.527-1 .43-1.563A6 6 0 1 1 21.75 8.25Z" />
  </svg>
);

const typeConfig = {
  Event: { Icon: EventIcon, color: 'text-sky-700', ringColor: 'ring-sky-200', bgColor: 'bg-sky-100' },
  Process: { Icon: ProcessIcon, color: 'text-indigo-700', ringColor: 'ring-indigo-200', bgColor: 'bg-indigo-100' },
  Condition: { Icon: ConditionIcon, color: 'text-amber-700', ringColor: 'ring-amber-200', bgColor: 'bg-amber-100' },
  RootCause: { Icon: RootCauseIcon, color: 'text-red-700', ringColor: 'ring-red-300', bgColor: 'bg-red-100' },
};

export const RootCauseDiagram: React.FC<RootCauseDiagramProps> = ({ data }) => {
  const sortedData = data ? [...data].sort((a, b) => a.step - b.step) : [];

  if (!sortedData || sortedData.length === 0) {
    return (
      <Card>
        <CardHeader>
          <h3 className="text-lg font-semibold text-sky-600">Root Cause Analysis Chain</h3>
        </CardHeader>
        <CardContent className="flex items-center justify-center h-48">
          <p className="text-slate-500">No root cause chain data available.</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <h3 className="text-lg font-semibold text-sky-600">Root Cause Analysis Chain</h3>
      </CardHeader>
      <CardContent>
        <div className="flow-root">
          <ul className="-mb-8">
            {sortedData.map((item, index) => {
              const config = typeConfig[item.type] || typeConfig.Event;
              const isLast = index === sortedData.length - 1;
              const type = typeof item.type === 'string' ? item.type : JSON.stringify(item.type);
              const description = typeof item.description === 'string' ? item.description : JSON.stringify(item.description);

              return (
                <li key={item.step}>
                  <div className="relative pb-8">
                    {!isLast ? (
                      <span className="absolute left-6 top-6 -ml-px h-full w-0.5 bg-slate-200" aria-hidden="true" />
                    ) : null}
                    <div className="relative flex items-start space-x-4">
                      <div className={`relative flex h-12 w-12 items-center justify-center rounded-full bg-white ring-4 ring-white ${config.ringColor}`}>
                        <div className={`flex h-10 w-10 items-center justify-center rounded-full ${config.bgColor}`}>
                          <config.Icon className={`h-6 w-6 ${config.color}`} aria-hidden="true" />
                        </div>
                      </div>
                      <div className="min-w-0 flex-1 pt-2">
                        <div className="flex justify-between items-baseline">
                          <p className={`font-semibold ${config.color}`}>{type}</p>
                          <p className="text-xs font-mono text-slate-500">Step {item.step}</p>
                        </div>
                        <p className="mt-1 text-slate-700">{description}</p>
                      </div>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      </CardContent>
    </Card>
  );
};
