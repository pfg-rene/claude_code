import { pct } from '../utils/formatters';
import { PAR_FILTERS } from '../utils/cohortCalculations';
import ExportButton from './ExportButton';

export default function DelinquencyRatesTable({ stratifications }) {
  if (!stratifications?.length) return null;

  const parLabels = Object.keys(PAR_FILTERS);

  const getParValue = (cohort, label) => {
    const filter = PAR_FILTERS[label];
    return Object.entries(cohort.dpdBins)
      .filter(([k]) => filter(k))
      .reduce((s, [, v]) => s + v.amount, 0);
  };

  const getExportData = () => {
    const headers = ['Metric', ...stratifications.map(c => c.cohort)];
    const rows = parLabels.map(label => [
      label,
      ...stratifications.map(c => pct(getParValue(c, label) / c.originated * 100)),
    ]);
    return [headers, ...rows];
  };

  return (
    <div className="bg-white rounded-lg shadow p-6 mb-6">
      <div className="flex justify-between items-center mb-4">
        <h2 className="text-xl font-bold">Delinquency Rates Breakdown</h2>
        <ExportButton getData={getExportData} filename="delinquency_rates.csv" />
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-xs">
          <thead>
            <tr className="border-b">
              <th className="text-left p-2">Metric</th>
              {stratifications.map(c => (
                <th key={c.cohort} className="text-right p-2">{c.cohort}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {parLabels.map(label => (
              <tr key={label} className="border-b hover:bg-gray-50">
                <td className="p-2 font-medium">{label}</td>
                {stratifications.map(c => {
                  const par = getParValue(c, label);
                  return (
                    <td key={c.cohort} className="text-right p-2">
                      {pct(par / c.originated * 100)}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
