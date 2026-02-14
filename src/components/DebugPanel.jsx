import { getCohort } from '../utils/cohortCalculations';

export default function DebugPanel({ data }) {
  return (
    <details className="mb-3 text-xs">
      <summary className="cursor-pointer text-gray-600 font-medium">Debug: Field Mappings & Sample Data</summary>
      <div className="mt-2 p-3 bg-gray-50 rounded border">
        <div className="font-medium mb-2">Cohort Date Field: {data.fields.date}</div>
        <div className="mb-2">Sample cohort calculation:</div>
        <div className="font-mono text-xs">
          {data.rows.slice(0, 3).map((row, i) => (
            <div key={i} className="mb-1">
              Row {i}: {row[data.fields.date]} → Cohort: {getCohort(row[data.fields.date])}
            </div>
          ))}
        </div>
        <div className="mt-2 border-t pt-2">
          <div className="font-medium mb-1">All Field Mappings:</div>
          <div className="grid grid-cols-2 gap-1">
            {Object.entries(data.fields).map(([k, v]) => (
              <div key={k}>{k}: <span className="text-blue-600">{Array.isArray(v) ? v.join(', ') : (v || 'NOT FOUND')}</span></div>
            ))}
          </div>
        </div>
      </div>
    </details>
  );
}
