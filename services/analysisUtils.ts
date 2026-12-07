import type { AnalysisResult } from '../types';

export interface ChartDatum {
  name: string;
  value: number;
}

export const aggregateErrorBreakdown = (
  data: AnalysisResult['error_breakdown'] | null | undefined
): { chartData: ChartDatum[]; totalErrors: number } => {
  if (!data || data.length === 0) return { chartData: [], totalErrors: 0 };
  const byCategory = new Map<string, number>();
  let totalErrors = 0;

  for (const { category, count } of data) {
    const name = typeof category === 'string' ? category : JSON.stringify(category);
    const safeCount = Number.isFinite(count) && count > 0 ? Math.trunc(count) : 0;
    byCategory.set(name, (byCategory.get(name) ?? 0) + safeCount);
    totalErrors += safeCount;
  }

  const chartData: ChartDatum[] = [];
  for (const [name, value] of byCategory) {
    chartData.push({ name, value });
  }
  return { chartData, totalErrors };
};

export const sortRootCauseChain = (
  data: AnalysisResult['root_cause_chain'] | null | undefined
): AnalysisResult['root_cause_chain'] => {
  if (!data || data.length === 0) return [];
  return [...data].sort((a, b) => a.step - b.step);
};
