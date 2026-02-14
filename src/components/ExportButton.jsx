import { Download } from 'lucide-react';
import { toCsvString, downloadCsv } from '../utils/csvExport';

export default function ExportButton({ getData, filename }) {
  const handleExport = () => {
    const rows = getData();
    const csv = toCsvString(rows);
    downloadCsv(csv, filename);
  };

  return (
    <button
      onClick={handleExport}
      className="inline-flex items-center gap-1 px-2 py-1 text-xs text-gray-600 hover:text-blue-600 hover:bg-blue-50 rounded"
      title="Export as CSV"
    >
      <Download className="h-3.5 w-3.5" />
      Export
    </button>
  );
}
