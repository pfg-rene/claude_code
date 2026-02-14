import { fmt, pct, formatRate } from '../utils/formatters';
import ExportButton from './ExportButton';

export default function CohortTable({ stratifications }) {
  if (!stratifications?.length) return null;

  const metrics = [
    {
      label: 'Outstanding balance',
      value: (c) => fmt(c.outstanding),
    },
    {
      label: '# of borrowers',
      value: (c) => c.borrowers.size,
    },
    {
      label: 'Avg outstanding by borrower',
      value: (c) => fmt(Object.values(c.borrowerOutstanding).reduce((s, v) => s + v, 0) / c.borrowers.size),
    },
    {
      label: 'Originated balance',
      value: (c) => fmt(c.originated),
    },
    {
      label: 'Total # of loans',
      value: (c) => c.loans,
    },
    {
      label: 'Max loan size',
      value: (c) => fmt(Math.max(...c.loanSizes)),
    },
    {
      label: 'Average loan size',
      value: (c) => fmt(c.originated / c.loans),
    },
    {
      label: 'Max Loan Size %',
      value: (c) => pct(Math.max(...c.loanSizes) / c.originated * 100),
    },
    {
      label: 'Avg Loan Concentration %',
      value: (c) => pct((c.originated / c.loans) / c.originated * 100),
    },
    {
      label: 'Weighted avg Monthly Interest Rate',
      value: (c) => c.originated > 0 ? formatRate(c.interestRateWeighted / c.originated, c.isPercentageFormat) : '0.00%',
    },
    {
      label: 'Average Monthly Interest Rate',
      value: (c) => c.interestRateCount > 0 ? formatRate(c.interestRateSum / c.interestRateCount, c.isPercentageFormat) : '0.00%',
    },
    {
      label: 'Weighted avg originated term',
      value: (c) => (c.termWeighted / c.originated).toFixed(1),
    },
  ];

  const getExportData = () => {
    const headers = ['Metric', ...stratifications.map(c => c.cohort)];
    const rows = metrics.map(m => [m.label, ...stratifications.map(c => m.value(c))]);
    return [headers, ...rows];
  };

  return (
    <div className="bg-white rounded-lg shadow p-6 mb-6">
      <div className="flex justify-between items-center mb-4">
        <h2 className="text-xl font-bold">Stratifications Table</h2>
        <ExportButton getData={getExportData} filename="stratifications.csv" />
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-xs">
          <thead>
            <tr className="border-b">
              <th className="text-left p-2 sticky left-0 bg-white">Metric</th>
              {stratifications.map(c => (
                <th key={c.cohort} className="text-right p-2 whitespace-nowrap">{c.cohort}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {metrics.map(m => (
              <tr key={m.label} className="border-b hover:bg-gray-50">
                <td className="p-2 font-medium sticky left-0 bg-white">{m.label}</td>
                {stratifications.map(c => (
                  <td key={c.cohort} className="text-right p-2">{m.value(c)}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
