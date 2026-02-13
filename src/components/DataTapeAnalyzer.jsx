import React, { useState, useMemo } from 'react';
import { Upload, AlertCircle, ArrowLeft } from 'lucide-react';

const DataTapeAnalyzer = ({ onBack }) => {
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const [fxRate, setFxRate] = useState(0.017);
  const [cohortsToShow, setCohortsToShow] = useState(12);
  const [loanTypeFilter, setLoanTypeFilter] = useState('All');
  const [displayMode, setDisplayMode] = useState('amount'); // 'amount', 'count', or 'percent'
  const [valueMode, setValueMode] = useState('outstanding'); // 'outstanding' or 'originated'
  const [activeTab, setActiveTab] = useState('stratifications'); // 'stratifications' or 'performance'
  const [selectedDateField, setSelectedDateField] = useState(null);

  const handleFileUpload = async (event) => {
    const file = event.target.files[0];
    if (!file) return;

    try {
      const text = await file.text();
      const lines = text.split('\n').filter(line => line.trim());

      const firstLine = lines[0];
      const tabCount = (firstLine.match(/\t/g) || []).length;
      const commaCount = (firstLine.match(/,/g) || []).length;
      const delimiter = tabCount > commaCount ? '\t' : ',';

      const parseLine = (line) => {
        const values = [];
        let current = '';
        let inQuotes = false;

        for (let i = 0; i < line.length; i++) {
          const char = line[i];
          const nextChar = line[i + 1];

          if (char === '"') {
            if (inQuotes && nextChar === '"') {
              current += '"';
              i++;
            } else {
              inQuotes = !inQuotes;
            }
          } else if (char === delimiter && !inQuotes) {
            values.push(current.trim());
            current = '';
          } else {
            current += char;
          }
        }
        values.push(current.trim());
        return values;
      };

      const headers = parseLine(lines[0]);

      const rows = [];
      for (let i = 1; i < lines.length && i < 100000; i++) {
        const values = parseLine(lines[i]);
        const row = {};
        headers.forEach((header, idx) => {
          row[header] = values[idx] || '';
        });
        rows.push(row);
      }

      const fields = {
        loanId: headers.find(h => h.includes('LOAN_ID')),
        customerId: headers.find(h => h.includes('CUSTOMER_ID')),
        dateOptions: headers.filter(h => h.includes('DATE') && !h.includes('DUE')),
        date: headers.find(h => h.includes('BEGIN_DATE')) || headers.find(h => h.includes('DISBURSEMENT_DATE')),
        endDate: headers.find(h => h.includes('END_DATE')),
        outstanding: headers.find(h => h.includes('CURRENT_PRINCIPAL_OUTSTANDING') || h.includes('OUTSTANDING_BALANCE')),
        originated: headers.find(h => h.includes('AMOUNT_DISBURSED') || h.includes('LOAN_AMOUNT')),
        dpd: headers.find(h => h.includes('CURRENT_DAYS_LATE') || h.includes('DPD')),
        region: headers.find(h => h === 'REGION'),
        industry: headers.find(h => h === 'INDUSTRY'),
        subindustry: headers.find(h => h === 'SUBINDUSTRY' || h.includes('SUB_INDUSTRY')),
        loanType: headers.find(h => h === 'LOAN_TYPE'),
        businessClass: headers.find(h => h.includes('BUSINESS_CLASSIFICATION')),
        term: headers.find(h => h === 'TERM'),
        interestRate: headers.find(h => h.includes('INTEREST_RATE') || h.includes('MONTHLY_INTEREST_RATE')),
        principalPaid: headers.find(h => h.includes('PAID_PRINCIPAL')),
        interestPaid: headers.find(h => h.includes('PAID_INTEREST')),
        feesPaid: headers.find(h => h.includes('PAID_FEES')),
      };

      setData({ rows, fields, headers });
      setSelectedDateField(fields.date);
      setError(null);
    } catch (err) {
      setError(err.message);
      setData(null);
    }
  };

  const getCohort = (dateStr) => {
    if (!dateStr) return null;

    if (dateStr.includes('/')) {
      const parts = dateStr.split('/');
      const month = parts[0].padStart(2, '0');
      const year = parts[2];
      return `${year}-${month}-01`;
    } else if (dateStr.includes('-')) {
      const parts = dateStr.split('-');
      const year = parts[0];
      const month = parts[1].padStart(2, '0');
      return `${year}-${month}-01`;
    }
    return null;
  };

  const stratifications = useMemo(() => {
    if (!data) return null;

    const { rows, fields } = data;
    const dateField = selectedDateField || fields.date;
    const filteredRows = loanTypeFilter === 'All'
      ? rows
      : rows.filter(r => r[fields.loanType] === loanTypeFilter);

    const cohortMap = {};
    const borrowerFirstLoan = {};

    // First pass: identify first loan for each borrower
    filteredRows.forEach(row => {
      const cohort = getCohort(row[dateField]);
      const customerId = row[fields.customerId];
      if (!cohort || !customerId) return;

      if (!borrowerFirstLoan[customerId] || cohort < borrowerFirstLoan[customerId]) {
        borrowerFirstLoan[customerId] = cohort;
      }
    });

    filteredRows.forEach(row => {
      const cohort = getCohort(row[dateField]);
      if (!cohort) return;

      if (!cohortMap[cohort]) {
        cohortMap[cohort] = {
          cohort,
          outstanding: 0,
          originated: 0,
          loans: 0,
          loanSizes: [],
          borrowers: new Set(),
          borrowerOutstanding: {},
          interestRateSum: 0,
          interestRateWeighted: 0,
          termSum: 0,
          termWeighted: 0,
          principalPaid: 0,
          interestPaid: 0,
          feesPaid: 0,
          dpdBins: {
            '0. Current': { amount: 0, count: 0 },
            '1. 1-29 DPD': { amount: 0, count: 0 },
            '2. 30-59 DPD': { amount: 0, count: 0 },
            '3. 60-89 DPD': { amount: 0, count: 0 },
            '4. 90-119 DPD': { amount: 0, count: 0 },
            '5. 120-149 DPD': { amount: 0, count: 0 },
            '6. 150-179 DPD': { amount: 0, count: 0 },
            '7. 180+ DPD': { amount: 0, count: 0 }
          },
          newBorrowers: 0,
          existingBorrowers: 0,
          byRegion: {},
          byIndustry: {},
          bySubindustry: {},
          byLoanType: {},
          byBusinessClass: {},
          byTerm: {},
        };
      }

      const c = cohortMap[cohort];
      const customerId = row[fields.customerId];
      const outstanding = parseFloat(row[fields.outstanding]?.replace(/,/g, '') || 0) * fxRate;
      const originated = parseFloat(row[fields.originated]?.replace(/,/g, '') || 0) * fxRate;
      const dpd = parseInt(row[fields.dpd] || 0);
      const interestRate = parseFloat(row[fields.interestRate]?.replace(/,/g, '') || 0);
      const term = parseFloat(row[fields.term] || 0);

      // Choose value based on valueMode
      const valueToUse = valueMode === 'outstanding' ? outstanding : originated;

      c.outstanding += outstanding;
      c.originated += originated;
      c.loans += 1;
      c.loanSizes.push(originated);

      if (customerId) {
        c.borrowers.add(customerId);
        c.borrowerOutstanding[customerId] = (c.borrowerOutstanding[customerId] || 0) + outstanding;

        if (borrowerFirstLoan[customerId] === cohort) {
          c.newBorrowers += originated;
        } else {
          c.existingBorrowers += originated;
        }
      }

      if (interestRate > 0) {
        c.interestRateSum += interestRate;
        c.interestRateWeighted += interestRate * originated;
        c.interestRateCount = (c.interestRateCount || 0) + 1;
      }

      if (term > 0) {
        c.termSum += term;
        c.termWeighted += term * originated;
      }

      if (fields.principalPaid) c.principalPaid += parseFloat(row[fields.principalPaid]?.replace(/,/g, '') || 0) * fxRate;
      if (fields.interestPaid) c.interestPaid += parseFloat(row[fields.interestPaid]?.replace(/,/g, '') || 0) * fxRate;
      if (fields.feesPaid) c.feesPaid += parseFloat(row[fields.feesPaid]?.replace(/,/g, '') || 0) * fxRate;

      // DPD bins - use selected value mode
      let bin;
      if (dpd === 0) bin = '0. Current';
      else if (dpd <= 29) bin = '1. 1-29 DPD';
      else if (dpd <= 59) bin = '2. 30-59 DPD';
      else if (dpd <= 89) bin = '3. 60-89 DPD';
      else if (dpd <= 119) bin = '4. 90-119 DPD';
      else if (dpd <= 149) bin = '5. 120-149 DPD';
      else if (dpd <= 179) bin = '6. 150-179 DPD';
      else bin = '7. 180+ DPD';

      c.dpdBins[bin].amount += valueToUse;
      c.dpdBins[bin].count += 1;

      // Distributions
      const region = row[fields.region] || 'Unknown';
      const industry = row[fields.industry] || 'Unknown';
      const subindustry = row[fields.subindustry] || 'Unknown';
      const loanType = row[fields.loanType] || 'Unknown';
      const businessClass = row[fields.businessClass] || 'Unknown';

      // Term binning
      let termBin;
      if (term <= 3) termBin = '1-3';
      else if (term <= 6) termBin = '4-6';
      else if (term <= 9) termBin = '7-9';
      else if (term <= 12) termBin = '10-12';
      else if (term <= 24) termBin = '13-24';
      else termBin = '>24';

      c.byRegion[region] = (c.byRegion[region] || 0) + originated;
      c.byIndustry[industry] = (c.byIndustry[industry] || 0) + originated;
      c.bySubindustry[subindustry] = (c.bySubindustry[subindustry] || 0) + originated;
      c.byLoanType[loanType] = (c.byLoanType[loanType] || 0) + originated;
      c.byBusinessClass[businessClass] = (c.byBusinessClass[businessClass] || 0) + originated;
      c.byTerm[termBin] = (c.byTerm[termBin] || 0) + originated;
    });

    const cohorts = Object.values(cohortMap).sort((a, b) => a.cohort.localeCompare(b.cohort));

    // Detect if interest rates are in decimal (0.03) or percentage (3) format
    const avgRate = cohorts.reduce((sum, c) => sum + (c.interestRateCount > 0 ? c.interestRateSum / c.interestRateCount : 0), 0) / cohorts.length;
    const isPercentageFormat = avgRate > 1;

    cohorts.forEach(c => {
      c.isPercentageFormat = isPercentageFormat;
    });

    return cohorts.slice(-cohortsToShow);
  }, [data, fxRate, cohortsToShow, loanTypeFilter, selectedDateField, valueMode]);

  const fmt = (val) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(val || 0);
  };

  const pct = (val) => {
    return (val || 0).toFixed(2) + '%';
  };

  const formatRate = (rate, isPercentageFormat) => {
    if (isPercentageFormat) {
      return rate.toFixed(2) + '%';
    } else {
      return (rate * 100).toFixed(2) + '%';
    }
  };

  const getDisplayValue = (amount, count, total) => {
    if (displayMode === 'amount') {
      return fmt(amount);
    } else if (displayMode === 'count') {
      return count;
    } else {
      // percent
      return pct((amount / total) * 100);
    }
  };

  if (!data) {
    return (
      <div className="min-h-screen bg-gray-50 p-8">
        <div className="max-w-4xl mx-auto">
          {onBack && (
            <button onClick={onBack} className="mb-4 inline-flex items-center gap-1 text-sm text-gray-600 hover:text-gray-900 cursor-pointer">
              <ArrowLeft className="w-4 h-4" /> Back to Home
            </button>
          )}
          <div className="bg-white rounded-lg shadow-lg p-8">
            <div className="text-center">
              <Upload className="mx-auto h-12 w-12 text-blue-500 mb-4" />
              <h1 className="text-2xl font-bold mb-2">Data Tape Analyzer</h1>
              <p className="text-gray-600 mb-6">Upload CSV data tape file</p>

              <label className="cursor-pointer inline-flex items-center px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700">
                <Upload className="mr-2 h-5 w-5" />
                Upload CSV File
                <input type="file" accept=".csv,.txt" onChange={handleFileUpload} className="hidden" />
              </label>

              {error && (
                <div className="mt-4 p-4 bg-red-50 border border-red-200 rounded-lg text-red-700">
                  <AlertCircle className="inline mr-2 h-5 w-5" />
                  {error}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }

  const loanTypes = data.fields.loanType ? [...new Set(data.rows.map(r => r[data.fields.loanType]))].filter(Boolean) : [];
  const totalOutstanding = stratifications?.reduce((s, c) => s + c.outstanding, 0) || 0;
  const totalOriginated = stratifications?.reduce((s, c) => s + c.originated, 0) || 0;
  const totalLoans = stratifications?.reduce((s, c) => s + c.loans, 0) || 0;
  const allBorrowers = new Set();
  stratifications?.forEach(c => c.borrowers.forEach(b => allBorrowers.add(b)));

  return (
    <div className="min-h-screen bg-gray-50 p-4">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="bg-white rounded-lg shadow p-6 mb-6">
          <div className="flex justify-between items-center mb-4">
            <div className="flex items-center gap-3">
              {onBack && (
                <button onClick={onBack} className="text-gray-500 hover:text-gray-800 cursor-pointer">
                  <ArrowLeft className="w-5 h-5" />
                </button>
              )}
              <h1 className="text-2xl font-bold">Data Tape Dashboard</h1>
            </div>
            <label className="cursor-pointer px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 text-sm">
              <Upload className="inline mr-2 h-4 w-4" />
              Upload New
              <input type="file" accept=".csv,.txt" onChange={handleFileUpload} className="hidden" />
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

          {/* Global Display Controls */}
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

          {/* Tabs */}
          {/* Debug Info */}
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
                    <div key={k}>{k}: <span className="text-blue-600">{v || 'NOT FOUND'}</span></div>
                  ))}
                </div>
              </div>
            </div>
          </details>

          <div className="flex gap-2 border-b">
            <button
              onClick={() => setActiveTab('stratifications')}
              className={`px-4 py-2 font-medium ${activeTab === 'stratifications' ? 'border-b-2 border-blue-600 text-blue-600' : 'text-gray-600'}`}
            >
              Portfolio Stratifications
            </button>
            <button
              onClick={() => setActiveTab('performance')}
              className={`px-4 py-2 font-medium ${activeTab === 'performance' ? 'border-b-2 border-blue-600 text-blue-600' : 'text-gray-600'}`}
            >
              Portfolio Performance
            </button>
          </div>
        </div>

        {/* Summary */}
        <div className="grid grid-cols-4 gap-4 mb-6">
          <div className="bg-white rounded-lg shadow p-4">
            <div className="text-sm text-gray-600">Total Outstanding</div>
            <div className="text-2xl font-bold">{fmt(totalOutstanding)}</div>
          </div>
          <div className="bg-white rounded-lg shadow p-4">
            <div className="text-sm text-gray-600">Total Originated</div>
            <div className="text-2xl font-bold">{fmt(totalOriginated)}</div>
          </div>
          <div className="bg-white rounded-lg shadow p-4">
            <div className="text-sm text-gray-600">Total Borrowers</div>
            <div className="text-2xl font-bold">{allBorrowers.size.toLocaleString()}</div>
          </div>
          <div className="bg-white rounded-lg shadow p-4">
            <div className="text-sm text-gray-600">Total Loans</div>
            <div className="text-2xl font-bold">{totalLoans.toLocaleString()}</div>
          </div>
        </div>

        {activeTab === 'stratifications' ? (
          <>
            {/* Stratifications Table */}
            <div className="bg-white rounded-lg shadow p-6 mb-6">
              <h2 className="text-xl font-bold mb-4">Stratifications Table</h2>
              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="border-b">
                      <th className="text-left p-2 sticky left-0 bg-white">Metric</th>
                      {stratifications?.map(c => (
                        <th key={c.cohort} className="text-right p-2 whitespace-nowrap">{c.cohort}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    <tr className="border-b hover:bg-gray-50">
                      <td className="p-2 font-medium sticky left-0 bg-white">Outstanding balance</td>
                      {stratifications?.map(c => (
                        <td key={c.cohort} className="text-right p-2">{fmt(c.outstanding)}</td>
                      ))}
                    </tr>
                    <tr className="border-b hover:bg-gray-50">
                      <td className="p-2 font-medium sticky left-0 bg-white"># of borrowers</td>
                      {stratifications?.map(c => (
                        <td key={c.cohort} className="text-right p-2">{c.borrowers.size}</td>
                      ))}
                    </tr>
                    <tr className="border-b hover:bg-gray-50">
                      <td className="p-2 font-medium sticky left-0 bg-white">Avg outstanding by borrower</td>
                      {stratifications?.map(c => (
                        <td key={c.cohort} className="text-right p-2">
                          {fmt(Object.values(c.borrowerOutstanding).reduce((s, v) => s + v, 0) / c.borrowers.size)}
                        </td>
                      ))}
                    </tr>
                    <tr className="border-b hover:bg-gray-50">
                      <td className="p-2 font-medium sticky left-0 bg-white">Originated balance</td>
                      {stratifications?.map(c => (
                        <td key={c.cohort} className="text-right p-2">{fmt(c.originated)}</td>
                      ))}
                    </tr>
                    <tr className="border-b hover:bg-gray-50">
                      <td className="p-2 font-medium sticky left-0 bg-white">Total # of loans</td>
                      {stratifications?.map(c => (
                        <td key={c.cohort} className="text-right p-2">{c.loans}</td>
                      ))}
                    </tr>
                    <tr className="border-b hover:bg-gray-50">
                      <td className="p-2 font-medium sticky left-0 bg-white">Max loan size</td>
                      {stratifications?.map(c => (
                        <td key={c.cohort} className="text-right p-2">{fmt(Math.max(...c.loanSizes))}</td>
                      ))}
                    </tr>
                    <tr className="border-b hover:bg-gray-50">
                      <td className="p-2 font-medium sticky left-0 bg-white">Average loan size</td>
                      {stratifications?.map(c => (
                        <td key={c.cohort} className="text-right p-2">{fmt(c.originated / c.loans)}</td>
                      ))}
                    </tr>
                    <tr className="border-b hover:bg-gray-50">
                      <td className="p-2 font-medium sticky left-0 bg-white">Max Loan Size %</td>
                      {stratifications?.map(c => (
                        <td key={c.cohort} className="text-right p-2">{pct(Math.max(...c.loanSizes) / c.originated * 100)}</td>
                      ))}
                    </tr>
                    <tr className="border-b hover:bg-gray-50">
                      <td className="p-2 font-medium sticky left-0 bg-white">Average Loan Size %</td>
                      {stratifications?.map(c => (
                        <td key={c.cohort} className="text-right p-2">{pct((c.originated / c.loans) / c.originated * 100)}</td>
                      ))}
                    </tr>
                    <tr className="border-b hover:bg-gray-50">
                      <td className="p-2 font-medium sticky left-0 bg-white">Weighted avg Monthly Interest Rate</td>
                      {stratifications?.map(c => (
                        <td key={c.cohort} className="text-right p-2">
                          {c.originated > 0 ? formatRate(c.interestRateWeighted / c.originated, c.isPercentageFormat) : '0.00%'}
                        </td>
                      ))}
                    </tr>
                    <tr className="border-b hover:bg-gray-50">
                      <td className="p-2 font-medium sticky left-0 bg-white">Average Monthly Interest Rate</td>
                      {stratifications?.map(c => (
                        <td key={c.cohort} className="text-right p-2">
                          {c.interestRateCount > 0 ? formatRate(c.interestRateSum / c.interestRateCount, c.isPercentageFormat) : '0.00%'}
                        </td>
                      ))}
                    </tr>
                    <tr className="border-b hover:bg-gray-50">
                      <td className="p-2 font-medium sticky left-0 bg-white">Weighted avg originated term</td>
                      {stratifications?.map(c => (
                        <td key={c.cohort} className="text-right p-2">{(c.termWeighted / c.originated).toFixed(1)}</td>
                      ))}
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>

            {/* DPD by Cohort */}
            <div className="bg-white rounded-lg shadow p-6 mb-6">
              <h2 className="text-xl font-bold mb-4">Outstanding Balance by Cohort and DPD Bin</h2>
              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="border-b">
                      <th className="text-left p-2 sticky left-0 bg-white">DPD Bin</th>
                      {stratifications?.map(c => (
                        <th key={c.cohort} className="text-right p-2 whitespace-nowrap">{c.cohort}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {Object.keys(stratifications?.[0]?.dpdBins || {}).map(bin => (
                      <tr key={bin} className="border-b hover:bg-gray-50">
                        <td className="p-2 font-medium sticky left-0 bg-white">{bin}</td>
                        {stratifications?.map(c => {
                          const total = valueMode === 'outstanding' ? c.outstanding : c.originated;
                          return (
                            <td key={c.cohort} className="text-right p-2">
                              {getDisplayValue(c.dpdBins[bin].amount, c.dpdBins[bin].count, total)}
                            </td>
                          );
                        })}
                      </tr>
                    ))}
                    <tr className="font-bold bg-gray-50">
                      <td className="p-2 sticky left-0 bg-gray-50">Total</td>
                      {stratifications?.map(c => {
                        const total = valueMode === 'outstanding' ? c.outstanding : c.originated;
                        return (
                          <td key={c.cohort} className="text-right p-2">
                            {displayMode === 'percent' ? '100.00%' : (displayMode === 'amount' ? fmt(total) : c.loans)}
                          </td>
                        );
                      })}
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>

            {/* Delinquency Rates */}
            <div className="bg-white rounded-lg shadow p-6 mb-6">
              <h2 className="text-xl font-bold mb-4">Delinquency Rates Breakdown</h2>
              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="border-b">
                      <th className="text-left p-2">Metric</th>
                      {stratifications?.map(c => (
                        <th key={c.cohort} className="text-right p-2">{c.cohort}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {['PAR 14+', 'PAR 30+', 'PAR 60+', 'PAR 90+', 'PAR 120+', 'PAR 180+'].map((label, idx) => {
                      const filters = [
                        (k) => !k.startsWith('0.'),
                        (k) => ['2. 30-59 DPD', '3. 60-89 DPD', '4. 90-119 DPD', '5. 120-149 DPD', '6. 150-179 DPD', '7. 180+ DPD'].includes(k),
                        (k) => ['3. 60-89 DPD', '4. 90-119 DPD', '5. 120-149 DPD', '6. 150-179 DPD', '7. 180+ DPD'].includes(k),
                        (k) => ['4. 90-119 DPD', '5. 120-149 DPD', '6. 150-179 DPD', '7. 180+ DPD'].includes(k),
                        (k) => ['5. 120-149 DPD', '6. 150-179 DPD', '7. 180+ DPD'].includes(k),
                        (k) => ['7. 180+ DPD'].includes(k),
                      ];
                      return (
                        <tr key={label} className="border-b hover:bg-gray-50">
                          <td className="p-2 font-medium">{label}</td>
                          {stratifications?.map(c => {
                            const par = Object.entries(c.dpdBins)
                              .filter(([k]) => filters[idx](k))
                              .reduce((s, [, v]) => s + v.amount, 0);
                            return (
                              <td key={c.cohort} className="text-right p-2">
                                {pct(par / c.originated * 100)}
                              </td>
                            );
                          })}
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            {/* New/Existing */}
            <div className="bg-white rounded-lg shadow p-6 mb-6">
              <h2 className="text-xl font-bold mb-4">Portfolio Distribution by New/Existing Customer</h2>
              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="border-b">
                      <th className="text-left p-2">Customer Type</th>
                      {stratifications?.map(c => (
                        <th key={c.cohort} className="text-right p-2">{c.cohort}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    <tr className="border-b hover:bg-gray-50">
                      <td className="p-2 font-medium">New</td>
                      {stratifications?.map(c => {
                        const newCount = Math.round(c.newBorrowers / (c.originated / c.loans));
                        const total = valueMode === 'outstanding' ? c.outstanding : c.originated;
                        return (
                          <td key={c.cohort} className="text-right p-2">
                            {getDisplayValue(c.newBorrowers, newCount, total)}
                          </td>
                        );
                      })}
                    </tr>
                    <tr className="border-b hover:bg-gray-50">
                      <td className="p-2 font-medium">Existing</td>
                      {stratifications?.map(c => {
                        const existingCount = Math.round(c.existingBorrowers / (c.originated / c.loans));
                        const total = valueMode === 'outstanding' ? c.outstanding : c.originated;
                        return (
                          <td key={c.cohort} className="text-right p-2">
                            {getDisplayValue(c.existingBorrowers, existingCount, total)}
                          </td>
                        );
                      })}
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>

            {/* By Term */}
            <div className="bg-white rounded-lg shadow p-6 mb-6">
              <h2 className="text-xl font-bold mb-4">Portfolio Distribution by Original Term</h2>
              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="border-b">
                      <th className="text-left p-2">Term (months)</th>
                      {stratifications?.map(c => (
                        <th key={c.cohort} className="text-right p-2">{c.cohort}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {['1-3', '4-6', '7-9', '10-12', '13-24', '>24'].map(bin => (
                      <tr key={bin} className="border-b hover:bg-gray-50">
                        <td className="p-2 font-medium">{bin}</td>
                        {stratifications?.map(c => {
                          const termCount = Math.round((c.byTerm[bin] || 0) / (c.originated / c.loans));
                          const total = valueMode === 'outstanding' ? c.outstanding : c.originated;
                          return (
                            <td key={c.cohort} className="text-right p-2">
                              {getDisplayValue(c.byTerm[bin] || 0, termCount, total)}
                            </td>
                          );
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* By Loan Type */}
            <div className="bg-white rounded-lg shadow p-6 mb-6">
              <h2 className="text-xl font-bold mb-4">Portfolio Distribution by Repayment Type</h2>
              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="border-b">
                      <th className="text-left p-2">Type</th>
                      {stratifications?.map(c => (
                        <th key={c.cohort} className="text-right p-2">{c.cohort}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {Object.keys(stratifications?.[0]?.byLoanType || {}).map(type => (
                      <tr key={type} className="border-b hover:bg-gray-50">
                        <td className="p-2">{type}</td>
                        {stratifications?.map(c => {
                          const typeCount = Math.round((c.byLoanType[type] || 0) / (c.originated / c.loans));
                          const total = valueMode === 'outstanding' ? c.outstanding : c.originated;
                          return (
                            <td key={c.cohort} className="text-right p-2">
                              {getDisplayValue(c.byLoanType[type] || 0, typeCount, total)}
                            </td>
                          );
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* By Business Class */}
            <div className="bg-white rounded-lg shadow p-6 mb-6">
              <h2 className="text-xl font-bold mb-4">Portfolio Distribution by Business Classification</h2>
              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="border-b">
                      <th className="text-left p-2">Classification</th>
                      {stratifications?.map(c => (
                        <th key={c.cohort} className="text-right p-2">{c.cohort}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {Object.keys(stratifications?.[0]?.byBusinessClass || {}).map(cls => (
                      <tr key={cls} className="border-b hover:bg-gray-50">
                        <td className="p-2">{cls}</td>
                        {stratifications?.map(c => {
                          const classCount = Math.round((c.byBusinessClass[cls] || 0) / (c.originated / c.loans));
                          const total = valueMode === 'outstanding' ? c.outstanding : c.originated;
                          return (
                            <td key={c.cohort} className="text-right p-2">
                              {getDisplayValue(c.byBusinessClass[cls] || 0, classCount, total)}
                            </td>
                          );
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* By Industry */}
            <div className="bg-white rounded-lg shadow p-6 mb-6">
              <h2 className="text-xl font-bold mb-4">Portfolio Distribution by Primary Industry</h2>
              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="border-b">
                      <th className="text-left p-2">Industry</th>
                      {stratifications?.map(c => (
                        <th key={c.cohort} className="text-right p-2">{c.cohort}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {Object.entries(stratifications?.[0]?.byIndustry || {})
                      .sort((a, b) => b[1] - a[1])
                      .slice(0, 15)
                      .map(([industry]) => (
                        <tr key={industry} className="border-b hover:bg-gray-50">
                          <td className="p-2">{industry}</td>
                          {stratifications?.map(c => {
                            const industryCount = Math.round((c.byIndustry[industry] || 0) / (c.originated / c.loans));
                            const total = valueMode === 'outstanding' ? c.outstanding : c.originated;
                            return (
                              <td key={c.cohort} className="text-right p-2">
                                {getDisplayValue(c.byIndustry[industry] || 0, industryCount, total)}
                              </td>
                            );
                          })}
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* By Region */}
            <div className="bg-white rounded-lg shadow p-6">
              <h2 className="text-xl font-bold mb-4">Portfolio Distribution by Region</h2>
              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="border-b">
                      <th className="text-left p-2">Region</th>
                      {stratifications?.map(c => (
                        <th key={c.cohort} className="text-right p-2">{c.cohort}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {Object.entries(stratifications?.[0]?.byRegion || {})
                      .sort((a, b) => b[1] - a[1])
                      .slice(0, 15)
                      .map(([region]) => (
                        <tr key={region} className="border-b hover:bg-gray-50">
                          <td className="p-2">{region}</td>
                          {stratifications?.map(c => {
                            const regionCount = Math.round((c.byRegion[region] || 0) / (c.originated / c.loans));
                            const total = valueMode === 'outstanding' ? c.outstanding : c.originated;
                            return (
                              <td key={c.cohort} className="text-right p-2">
                                {getDisplayValue(c.byRegion[region] || 0, regionCount, total)}
                              </td>
                            );
                          })}
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        ) : (
          <>
            {/* Portfolio Performance Section */}

            {/* Collections Chart */}
            <div className="bg-white rounded-lg shadow p-6 mb-6">
              <h2 className="text-xl font-bold mb-4">Principal Collections % by Cohort</h2>
              <div className="mb-4">
                <svg viewBox="0 0 800 300" className="w-full">
                  {/* Grid lines */}
                  {[0, 25, 50, 75, 100].map((val, i) => (
                    <g key={i}>
                      <line x1="60" y1={250 - val * 2} x2="780" y2={250 - val * 2} stroke="#e5e7eb" strokeWidth="1" />
                      <text x="45" y={255 - val * 2} fontSize="10" fill="#6b7280" textAnchor="end">{val}%</text>
                    </g>
                  ))}

                  {/* Bars */}
                  {stratifications?.map((c, i) => {
                    const collected = c.originated - c.outstanding;
                    const collectionPct = c.originated > 0 ? (collected / c.originated * 100) : 0;
                    const x = 70 + i * (700 / stratifications.length);
                    const barWidth = (700 / stratifications.length) * 0.7;
                    const barHeight = Math.max(collectionPct * 2, 1);

                    return (
                      <g key={c.cohort}>
                        <rect
                          x={x}
                          y={250 - barHeight}
                          width={barWidth}
                          height={barHeight}
                          fill="#3b82f6"
                        />
                        <text
                          x={x + barWidth / 2}
                          y={270}
                          fontSize="9"
                          fill="#6b7280"
                          textAnchor="middle"
                          transform={`rotate(-45 ${x + barWidth / 2} 270)`}
                        >
                          {c.cohort}
                        </text>
                      </g>
                    );
                  })}
                </svg>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="border-b">
                      <th className="text-left p-2">Cohort</th>
                      <th className="text-right p-2">Originated</th>
                      <th className="text-right p-2">Outstanding</th>
                      <th className="text-right p-2">Collected</th>
                      <th className="text-right p-2">Collection %</th>
                    </tr>
                  </thead>
                  <tbody>
                    {stratifications?.map(c => {
                      const collected = c.originated - c.outstanding;
                      const collectionPct = c.originated > 0 ? (collected / c.originated * 100) : 0;
                      return (
                        <tr key={c.cohort} className="border-b hover:bg-gray-50">
                          <td className="p-2 font-medium">{c.cohort}</td>
                          <td className="text-right p-2">{fmt(c.originated)}</td>
                          <td className="text-right p-2">{fmt(c.outstanding)}</td>
                          <td className="text-right p-2">{fmt(collected)}</td>
                          <td className="text-right p-2">{pct(collectionPct)}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            {/* MOIC Chart */}
            {data.fields.principalPaid && (
              <div className="bg-white rounded-lg shadow p-6 mb-6">
                <h2 className="text-xl font-bold mb-4">Yield by Cohort (MOIC)</h2>
                <div className="mb-4">
                  <svg viewBox="0 0 800 300" className="w-full">
                    {/* Grid lines */}
                    {[0, 0.5, 1.0, 1.5, 2.0].map((val, i) => (
                      <g key={i}>
                        <line x1="60" y1={250 - val * 100} x2="780" y2={250 - val * 100} stroke="#e5e7eb" strokeWidth="1" />
                        <text x="45" y={255 - val * 100} fontSize="10" fill="#6b7280" textAnchor="end">{val.toFixed(1)}x</text>
                      </g>
                    ))}

                    {/* Line */}
                    <polyline
                      points={stratifications?.map((c, i) => {
                        const totalInflows = c.principalPaid + c.interestPaid + c.feesPaid;
                        const moic = c.originated > 0 ? totalInflows / c.originated : 0;
                        const x = 70 + i * (700 / (stratifications.length - 1));
                        const y = 250 - Math.min(moic, 2) * 100;
                        return `${x},${y}`;
                      }).join(' ')}
                      fill="none"
                      stroke="#10b981"
                      strokeWidth="3"
                    />

                    {/* Points */}
                    {stratifications?.map((c, i) => {
                      const totalInflows = c.principalPaid + c.interestPaid + c.feesPaid;
                      const moic = c.originated > 0 ? totalInflows / c.originated : 0;
                      const x = 70 + i * (700 / (stratifications.length - 1));
                      const y = 250 - Math.min(moic, 2) * 100;

                      return (
                        <g key={c.cohort}>
                          <circle cx={x} cy={y} r="4" fill="#10b981" />
                          <text
                            x={x}
                            y={270}
                            fontSize="9"
                            fill="#6b7280"
                            textAnchor="middle"
                            transform={`rotate(-45 ${x} 270)`}
                          >
                            {c.cohort}
                          </text>
                        </g>
                      );
                    })}
                  </svg>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-xs">
                    <thead>
                      <tr className="border-b">
                        <th className="text-left p-2">Cohort</th>
                        <th className="text-right p-2">Originated</th>
                        <th className="text-right p-2">Total Inflows</th>
                        <th className="text-right p-2">MOIC</th>
                      </tr>
                    </thead>
                    <tbody>
                      {stratifications?.map(c => {
                        const totalInflows = c.principalPaid + c.interestPaid + c.feesPaid;
                        const moic = c.originated > 0 ? totalInflows / c.originated : 0;
                        return (
                          <tr key={c.cohort} className="border-b hover:bg-gray-50">
                            <td className="p-2 font-medium">{c.cohort}</td>
                            <td className="text-right p-2">{fmt(c.originated)}</td>
                            <td className="text-right p-2">{fmt(totalInflows)}</td>
                            <td className="text-right p-2">{moic.toFixed(2)}x</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* NPL Rates Chart */}
            <div className="bg-white rounded-lg shadow p-6 mb-6">
              <h2 className="text-xl font-bold mb-4">Cohort NPL Rates (PAR 90+)</h2>
              <div className="mb-4">
                <svg viewBox="0 0 800 300" className="w-full">
                  {/* Grid lines */}
                  {[0, 5, 10, 15, 20].map((val, i) => (
                    <g key={i}>
                      <line x1="60" y1={250 - val * 10} x2="780" y2={250 - val * 10} stroke="#e5e7eb" strokeWidth="1" />
                      <text x="45" y={255 - val * 10} fontSize="10" fill="#6b7280" textAnchor="end">{val}%</text>
                    </g>
                  ))}

                  {/* Area fill */}
                  <polygon
                    points={`60,250 ${stratifications?.map((c, i) => {
                      const npl = Object.entries(c.dpdBins)
                        .filter(([k]) => ['4. 90-119 DPD', '5. 120-149 DPD', '6. 150-179 DPD', '7. 180+ DPD'].includes(k))
                        .reduce((s, [, v]) => s + v.amount, 0);
                      const nplPct = c.originated > 0 ? (npl / c.originated * 100) : 0;
                      const x = 70 + i * (700 / (stratifications.length - 1));
                      const y = 250 - Math.min(nplPct, 20) * 10;
                      return `${x},${y}`;
                    }).join(' ')} 780,250`}
                    fill="#ef4444"
                    fillOpacity="0.2"
                  />

                  {/* Line */}
                  <polyline
                    points={stratifications?.map((c, i) => {
                      const npl = Object.entries(c.dpdBins)
                        .filter(([k]) => ['4. 90-119 DPD', '5. 120-149 DPD', '6. 150-179 DPD', '7. 180+ DPD'].includes(k))
                        .reduce((s, [, v]) => s + v.amount, 0);
                      const nplPct = c.originated > 0 ? (npl / c.originated * 100) : 0;
                      const x = 70 + i * (700 / (stratifications.length - 1));
                      const y = 250 - Math.min(nplPct, 20) * 10;
                      return `${x},${y}`;
                    }).join(' ')}
                    fill="none"
                    stroke="#ef4444"
                    strokeWidth="3"
                  />

                  {/* Points */}
                  {stratifications?.map((c, i) => {
                    const npl = Object.entries(c.dpdBins)
                      .filter(([k]) => ['4. 90-119 DPD', '5. 120-149 DPD', '6. 150-179 DPD', '7. 180+ DPD'].includes(k))
                      .reduce((s, [, v]) => s + v.amount, 0);
                    const nplPct = c.originated > 0 ? (npl / c.originated * 100) : 0;
                    const x = 70 + i * (700 / (stratifications.length - 1));
                    const y = 250 - Math.min(nplPct, 20) * 10;

                    return (
                      <g key={c.cohort}>
                        <circle cx={x} cy={y} r="4" fill="#ef4444" />
                        <text
                          x={x}
                          y={270}
                          fontSize="9"
                          fill="#6b7280"
                          textAnchor="middle"
                          transform={`rotate(-45 ${x} 270)`}
                        >
                          {c.cohort}
                        </text>
                      </g>
                    );
                  })}
                </svg>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="border-b">
                      <th className="text-left p-2">Cohort</th>
                      <th className="text-right p-2">Originated</th>
                      <th className="text-right p-2">NPL Amount</th>
                      <th className="text-right p-2">NPL %</th>
                    </tr>
                  </thead>
                  <tbody>
                    {stratifications?.map(c => {
                      const npl = Object.entries(c.dpdBins)
                        .filter(([k]) => ['4. 90-119 DPD', '5. 120-149 DPD', '6. 150-179 DPD', '7. 180+ DPD'].includes(k))
                        .reduce((s, [, v]) => s + v.amount, 0);
                      const nplPct = c.originated > 0 ? (npl / c.originated * 100) : 0;
                      return (
                        <tr key={c.cohort} className="border-b hover:bg-gray-50">
                          <td className="p-2 font-medium">{c.cohort}</td>
                          <td className="text-right p-2">{fmt(c.originated)}</td>
                          <td className="text-right p-2">{fmt(npl)}</td>
                          <td className="text-right p-2">{pct(nplPct)}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Delinquency Trend Chart */}
            <div className="bg-white rounded-lg shadow p-6">
              <h2 className="text-xl font-bold mb-4">Delinquency Rates Trend by Cohort</h2>
              <div className="mb-4">
                <svg viewBox="0 0 800 300" className="w-full">
                  {/* Grid lines */}
                  {[0, 5, 10, 15, 20].map((val, i) => (
                    <g key={i}>
                      <line x1="60" y1={250 - val * 10} x2="780" y2={250 - val * 10} stroke="#e5e7eb" strokeWidth="1" />
                      <text x="45" y={255 - val * 10} fontSize="10" fill="#6b7280" textAnchor="end">{val}%</text>
                    </g>
                  ))}

                  {/* PAR 30+ Line */}
                  <polyline
                    points={stratifications?.map((c, i) => {
                      const par30 = Object.entries(c.dpdBins)
                        .filter(([k]) => ['2. 30-59 DPD', '3. 60-89 DPD', '4. 90-119 DPD', '5. 120-149 DPD', '6. 150-179 DPD', '7. 180+ DPD'].includes(k))
                        .reduce((s, [, v]) => s + v.amount, 0);
                      const par30Pct = c.originated > 0 ? (par30 / c.originated * 100) : 0;
                      const x = 70 + i * (700 / (stratifications.length - 1));
                      const y = 250 - Math.min(par30Pct, 20) * 10;
                      return `${x},${y}`;
                    }).join(' ')}
                    fill="none"
                    stroke="#f59e0b"
                    strokeWidth="2"
                  />

                  {/* PAR 60+ Line */}
                  <polyline
                    points={stratifications?.map((c, i) => {
                      const par60 = Object.entries(c.dpdBins)
                        .filter(([k]) => ['3. 60-89 DPD', '4. 90-119 DPD', '5. 120-149 DPD', '6. 150-179 DPD', '7. 180+ DPD'].includes(k))
                        .reduce((s, [, v]) => s + v.amount, 0);
                      const par60Pct = c.originated > 0 ? (par60 / c.originated * 100) : 0;
                      const x = 70 + i * (700 / (stratifications.length - 1));
                      const y = 250 - Math.min(par60Pct, 20) * 10;
                      return `${x},${y}`;
                    }).join(' ')}
                    fill="none"
                    stroke="#ef4444"
                    strokeWidth="2"
                  />

                  {/* PAR 90+ Line */}
                  <polyline
                    points={stratifications?.map((c, i) => {
                      const par90 = Object.entries(c.dpdBins)
                        .filter(([k]) => ['4. 90-119 DPD', '5. 120-149 DPD', '6. 150-179 DPD', '7. 180+ DPD'].includes(k))
                        .reduce((s, [, v]) => s + v.amount, 0);
                      const par90Pct = c.originated > 0 ? (par90 / c.originated * 100) : 0;
                      const x = 70 + i * (700 / (stratifications.length - 1));
                      const y = 250 - Math.min(par90Pct, 20) * 10;
                      return `${x},${y}`;
                    }).join(' ')}
                    fill="none"
                    stroke="#dc2626"
                    strokeWidth="2"
                  />

                  {/* X-axis labels */}
                  {stratifications?.map((c, i) => {
                    const x = 70 + i * (700 / (stratifications.length - 1));
                    return (
                      <text
                        key={c.cohort}
                        x={x}
                        y={270}
                        fontSize="9"
                        fill="#6b7280"
                        textAnchor="middle"
                        transform={`rotate(-45 ${x} 270)`}
                      >
                        {c.cohort}
                      </text>
                    );
                  })}
                </svg>
              </div>
              <div className="flex gap-4 justify-center text-sm">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-0.5 bg-amber-500"></div>
                  <span>PAR 30+</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-8 h-0.5 bg-red-500"></div>
                  <span>PAR 60+</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-8 h-0.5 bg-red-600"></div>
                  <span>PAR 90+</span>
                </div>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export default DataTapeAnalyzer;
