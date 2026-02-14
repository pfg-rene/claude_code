import { Upload } from 'lucide-react';
import DebugPanel from './DebugPanel';

export default function ControlPanel({
  data,
  fxRate, setFxRate,
  selectedDateField, setSelectedDateField,
  cohortsToShow, setCohortsToShow,
  loanTypeFilter, setLoanTypeFilter,
  loanTypes,
  displayMode, setDisplayMode,
  valueMode, setValueMode,
  activeTab, setActiveTab,
  onFileUpload,
}) {
  const tabs = [
    { key: 'stratifications', label: 'Portfolio Stratifications' },
    { key: 'performance', label: 'Portfolio Performance' },
    { key: 'rawdata', label: 'Raw Data' },
  ];

  return (
    <div className="bg-white rounded-lg shadow p-6 mb-6">
      <div className="flex justify-between items-center mb-4">
        <h1 className="text-2xl font-bold">Data Tape Dashboard</h1>
        <label className="cursor-pointer px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 text-sm">
          <Upload className="inline mr-2 h-4 w-4" />
          Upload New
          <input type="file" accept=".csv,.txt" onChange={onFileUpload} className="hidden" />
        </label>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mb-4">
        <div>
          <label className="block text-sm font-medium mb-1">FX Rate to USD</label>
          <input
            type="number"
            step="0.0001"
            value={fxRate}
            onChange={(e) => setFxRate(parseFloat(e.target.value) || 0)}
            className="w-full px-3 py-2 border rounded-lg text-sm"
          />
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">Cohort Date Field</label>
          <select
            value={selectedDateField || data.fields.date}
            onChange={(e) => setSelectedDateField(e.target.value)}
            className="w-full px-3 py-2 border rounded-lg text-sm"
          >
            {data.fields.dateOptions?.map(field => (
              <option key={field} value={field}>{field}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">Cohorts to Show</label>
          <input
            type="number"
            min="1"
            max="24"
            value={cohortsToShow}
            onChange={(e) => setCohortsToShow(parseInt(e.target.value) || 12)}
            className="w-full px-3 py-2 border rounded-lg text-sm"
          />
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">Loan Type</label>
          <select
            value={loanTypeFilter}
            onChange={(e) => setLoanTypeFilter(e.target.value)}
            className="w-full px-3 py-2 border rounded-lg text-sm"
          >
            <option>All</option>
            {loanTypes.map(t => <option key={t}>{t}</option>)}
          </select>
        </div>
        <div className="text-sm text-gray-600 flex items-end pb-2">
          {data.rows.length.toLocaleString()} rows loaded
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4 mb-4">
        <div>
          <label className="block text-sm font-medium mb-1">Display As</label>
          <select
            value={displayMode}
            onChange={(e) => setDisplayMode(e.target.value)}
            className="w-full px-3 py-2 border rounded-lg text-sm"
          >
            <option value="amount">Amount ($)</option>
            <option value="count"># of Loans</option>
            <option value="percent">% of Column</option>
          </select>
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">Value to Use</label>
          <select
            value={valueMode}
            onChange={(e) => setValueMode(e.target.value)}
            className="w-full px-3 py-2 border rounded-lg text-sm"
          >
            <option value="outstanding">Outstanding Balance</option>
            <option value="originated">Originated Balance</option>
          </select>
        </div>
      </div>

      <DebugPanel data={data} />

      <div className="flex gap-2 border-b">
        {tabs.map(tab => (
          <button
            key={tab.key}
            onClick={() => setActiveTab(tab.key)}
            className={`px-4 py-2 font-medium ${activeTab === tab.key ? 'border-b-2 border-blue-600 text-blue-600' : 'text-gray-600'}`}
          >
            {tab.label}
          </button>
        ))}
      </div>
    </div>
  );
}
