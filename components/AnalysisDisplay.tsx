import React, { useState } from 'react';
import { AnalysisResult } from '../types';
import { Summary } from './analysis/Summary';
import { RootCauseDiagram } from './analysis/RootCauseDiagram';
import { ErrorChart } from './analysis/ErrorChart';
import { Recommendations } from './analysis/Recommendations';
import { Button } from './ui/Button';
import { createReportHash, verifyOnSolana } from '../services/solanaService';

interface AnalysisDisplayProps {
  result: AnalysisResult;
  onRecommendationClick: (text: string) => void;
}

export const AnalysisDisplay: React.FC<AnalysisDisplayProps> = ({ result, onRecommendationClick }) => {
  const [isVerifying, setIsVerifying] = useState(false);
  const [transactionId, setTransactionId] = useState<string | null>(null);
  const [verificationError, setVerificationError] = useState<string | null>(null);

  const handleVerify = async () => {
    setIsVerifying(true);
    setTransactionId(null);
    setVerificationError(null);
    try {
      const reportString = JSON.stringify(result);
      const hash = await createReportHash(reportString);
      const txId = await verifyOnSolana(hash);
      setTransactionId(txId);
    } catch (err: any) {
      setVerificationError(err.message || 'Verification failed.');
    } finally {
      setIsVerifying(false);
    }
  };

  return (
    <div className="space-y-6">
      <Summary text={result.summary} />
      
      <div className="grid grid-cols-1 gap-6">
        <RootCauseDiagram data={result.root_cause_chain} />
        <ErrorChart data={result.error_breakdown} />
      </div>
      
      <Recommendations data={result.recommendations} onRecommendationClick={onRecommendationClick} />

      <div className="p-4 bg-slate-50 border border-slate-200 rounded-lg text-center">
        <h3 className="font-semibold text-slate-800 mb-2">Verify Report Integrity on Solana</h3>
        <p className="text-sm text-slate-600 mb-4">
          Generate a SHA-256 hash of this report and simulate anchoring it to the Solana devnet to ensure its integrity and create an immutable audit trail.
        </p>
        <Button onClick={handleVerify} isLoading={isVerifying} disabled={isVerifying}>
          {isVerifying ? 'Verifying...' : 'Verify on Solana Devnet'}
        </Button>
        {transactionId && (
          <div className="mt-4 p-3 bg-green-50 border border-green-200 rounded-md">
            <p className="text-sm text-green-800">
              <strong>Verification Successful!</strong> Solana (devnet) Transaction ID:
            </p>
            <a 
              href={`https://explorer.solana.com/tx/${transactionId}?cluster=devnet`} 
              target="_blank" 
              rel="noopener noreferrer" 
              className="text-xs text-green-700 font-mono break-all hover:underline"
            >
              {transactionId}
            </a>
          </div>
        )}
        {verificationError && (
          <div className="mt-4 p-3 bg-red-50 border border-red-200 rounded-md">
            <p className="text-sm text-red-800">
              <strong>Verification Failed:</strong> {verificationError}
            </p>
          </div>
        )}
      </div>
    </div>
  );
};
