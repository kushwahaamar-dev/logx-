import React from 'react';
import { PieChart, Pie, Cell, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { Card, CardHeader, CardContent } from '../ui/Card';
import { AnalysisResult } from '../../types';

interface ErrorChartProps {
  data: AnalysisResult['error_breakdown'];
}

// A color palette suitable for a light theme
const COLORS = ['#0ea5e9', '#14b8a6', '#8b5cf6', '#ec4899', '#f97316', '#eab308'];

export const ErrorChart: React.FC<ErrorChartProps> = ({ data }) => {
  const chartData = data.map(({ category, count }) => ({
    name: typeof category === 'string' ? category : JSON.stringify(category),
    value: count
  }));
  const totalErrors = chartData.reduce((acc, entry) => acc + entry.value, 0);

  return (
    <Card>
      <CardHeader>
        <h3 className="text-lg font-semibold text-sky-600">Error Breakdown</h3>
      </CardHeader>
      <CardContent>
        {totalErrors > 0 ? (
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={chartData}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  outerRadius={100}
                  fill="#8884d8"
                  dataKey="value"
                  nameKey="name"
                >
                  {chartData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#ffffff',
                    borderColor: '#e2e8f0',
                    borderRadius: '0.5rem',
                  }}
                  itemStyle={{ color: '#1e293b' }}
                />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
        ) : (
             <div className="h-[300px] flex items-center justify-center">
                <p className="text-slate-500">No errors detected in the provided logs.</p>
            </div>
        )}
      </CardContent>
    </Card>
  );
};