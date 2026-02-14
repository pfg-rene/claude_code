import { getDisplayValue, fmt } from '../utils/formatters';
import ExportButton from './ExportButton';

export default function DistributionTable({
  title,
  categoryLabel,
  categories,
  stratifications,
  getCategoryData,
  getTotal,
  displayMode,
  showTotalsRow = true,
}) {
  if (!stratifications?.length || !categories?.length) return null;

  const getExportData = () => {
    const headers = [categoryLabel, ...stratifications.map(c => c.cohort)];
    const rows = categories.map(cat => [
      cat,
      ...stratifications.map(c => {
        const d = getCategoryData(c, cat);
        const total = getTotal(c);
        return displayMode === 'amount' ? d.amount : displayMode === 'count' ? d.count : (total > 0 ? ((d.amount / total) * 100).toFixed(2) + '%' : '0%');
      }),
    ]);
    return [headers, ...rows];
  };

  return (
    <div className="bg-white rounded-lg shadow p-6 mb-6">
      <div className="flex justify-between items-center mb-4">
        <h2 className="text-xl font-bold">{title}</h2>
        <ExportButton getData={getExportData} filename={`${title.replace(/\s+/g, '_').toLowerCase()}.csv`} />
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-xs">
          <thead>
            <tr className="border-b">
              <th className="text-left p-2 sticky left-0 bg-white">{categoryLabel}</th>
              {stratifications.map(c => (
                <th key={c.cohort} className="text-right p-2 whitespace-nowrap">{c.cohort}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {categories.map(cat => (
              <tr key={cat} className="border-b hover:bg-gray-50">
                <td className="p-2 font-medium sticky left-0 bg-white">{cat}</td>
                {stratifications.map(c => {
                  const d = getCategoryData(c, cat);
                  const total = getTotal(c);
                  return (
                    <td key={c.cohort} className="text-right p-2">
                      {getDisplayValue(d.amount, d.count, total, displayMode)}
                    </td>
                  );
                })}
              </tr>
            ))}
            {showTotalsRow && (
              <tr className="font-bold bg-gray-50">
                <td className="p-2 sticky left-0 bg-gray-50">Total</td>
                {stratifications.map(c => {
                  const total = getTotal(c);
                  const totalCount = categories.reduce((s, cat) => s + (getCategoryData(c, cat)?.count || 0), 0);
                  return (
                    <td key={c.cohort} className="text-right p-2">
                      {displayMode === 'percent' ? '100.00%' : displayMode === 'amount' ? fmt(total) : totalCount}
                    </td>
                  );
                })}
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
