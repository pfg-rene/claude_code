export default function RawDataTable({ headers, rows, maxRows = 100 }) {
  const displayRows = rows.slice(0, maxRows);

  return (
    <div className="bg-white rounded-lg shadow p-6 mb-6">
      <div className="flex justify-between items-center mb-4">
        <h2 className="text-xl font-bold">Raw Data</h2>
        <span className="text-sm text-gray-500">
          Showing {displayRows.length.toLocaleString()} of {rows.length.toLocaleString()} rows
        </span>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-xs">
          <thead>
            <tr className="border-b">
              <th className="text-left p-2 text-gray-500">#</th>
              {headers.map(h => (
                <th key={h} className="text-left p-2 whitespace-nowrap">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {displayRows.map((row, i) => (
              <tr key={i} className="border-b hover:bg-gray-50">
                <td className="p-2 text-gray-400">{i + 1}</td>
                {headers.map(h => (
                  <td key={h} className="p-2 whitespace-nowrap max-w-xs truncate">{row[h]}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
