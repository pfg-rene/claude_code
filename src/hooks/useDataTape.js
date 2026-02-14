import { useState, useMemo, useCallback } from 'react';
import { parseCSV, detectFields } from '../utils/csvParser';
import { computeCohorts } from '../utils/cohortCalculations';

export function useDataTape() {
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [fxRate, setFxRate] = useState(0.017);
  const [cohortsToShow, setCohortsToShow] = useState(12);
  const [loanTypeFilter, setLoanTypeFilter] = useState('All');
  const [displayMode, setDisplayMode] = useState('amount');
  const [valueMode, setValueMode] = useState('outstanding');
  const [activeTab, setActiveTab] = useState('stratifications');
  const [selectedDateField, setSelectedDateField] = useState(null);

  const handleFileUpload = useCallback(async (event) => {
    const file = event.target?.files?.[0] || event;
    if (!file) return;

    setIsLoading(true);
    setError(null);

    // Use setTimeout to let the loading state render before blocking parse
    setTimeout(async () => {
      try {
        const text = await file.text();
        const { headers, rows } = parseCSV(text);
        const fields = detectFields(headers);
        setData({ rows, fields, headers });
        setSelectedDateField(fields.date);
        setError(null);
      } catch (err) {
        setError(err.message);
        setData(null);
      } finally {
        setIsLoading(false);
      }
    }, 0);
  }, []);

  const filteredRows = useMemo(() => {
    if (!data) return [];
    if (loanTypeFilter === 'All') return data.rows;
    return data.rows.filter(r => r[data.fields.loanType] === loanTypeFilter);
  }, [data, loanTypeFilter]);

  const stratifications = useMemo(() => {
    if (!data) return null;
    const dateField = selectedDateField || data.fields.date;
    const cohorts = computeCohorts(filteredRows, data.fields, { fxRate, valueMode, dateField });
    return cohorts.slice(-cohortsToShow);
  }, [data, filteredRows, fxRate, cohortsToShow, selectedDateField, valueMode]);

  const loanTypes = useMemo(() => {
    if (!data?.fields.loanType) return [];
    return [...new Set(data.rows.map(r => r[data.fields.loanType]))].filter(Boolean);
  }, [data]);

  const totals = useMemo(() => {
    if (!stratifications) return { outstanding: 0, originated: 0, loans: 0, borrowers: 0 };
    const allBorrowers = new Set();
    stratifications.forEach(c => c.borrowers.forEach(b => allBorrowers.add(b)));
    return {
      outstanding: stratifications.reduce((s, c) => s + c.outstanding, 0),
      originated: stratifications.reduce((s, c) => s + c.originated, 0),
      loans: stratifications.reduce((s, c) => s + c.loans, 0),
      borrowers: allBorrowers.size,
    };
  }, [stratifications]);

  return {
    data,
    error,
    isLoading,
    fxRate, setFxRate,
    cohortsToShow, setCohortsToShow,
    loanTypeFilter, setLoanTypeFilter,
    displayMode, setDisplayMode,
    valueMode, setValueMode,
    activeTab, setActiveTab,
    selectedDateField, setSelectedDateField,
    handleFileUpload,
    stratifications,
    loanTypes,
    totals,
  };
}
