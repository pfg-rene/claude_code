import { useMemo } from 'react';
import { useDataTape } from '../hooks/useDataTape';
import { DPD_BIN_KEYS, TERM_BINS } from '../utils/cohortCalculations';
import FileUpload from './FileUpload';
import ControlPanel from './ControlPanel';
import SummaryCards from './SummaryCards';
import CohortTable from './CohortTable';
import DistributionTable from './DistributionTable';
import DelinquencyRatesTable from './DelinquencyRatesTable';
import PerformanceSection from './PerformanceSection';
import RawDataTable from './RawDataTable';

const DataTapeAnalyzer = () => {
  const {
    data, error, isLoading,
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
  } = useDataTape();

  // Derive sorted category lists for distribution tables
  const regionCategories = useMemo(() => {
    if (!stratifications?.length) return [];
    const first = stratifications[0].byRegion;
    return Object.keys(first).sort((a, b) => (first[b]?.amount || 0) - (first[a]?.amount || 0)).slice(0, 15);
  }, [stratifications]);

  const industryCategories = useMemo(() => {
    if (!stratifications?.length) return [];
    const first = stratifications[0].byIndustry;
    return Object.keys(first).sort((a, b) => (first[b]?.amount || 0) - (first[a]?.amount || 0)).slice(0, 15);
  }, [stratifications]);

  const loanTypeCategories = useMemo(() => {
    if (!stratifications?.length) return [];
    return Object.keys(stratifications[0].byLoanType || {});
  }, [stratifications]);

  const businessClassCategories = useMemo(() => {
    if (!stratifications?.length) return [];
    return Object.keys(stratifications[0].byBusinessClass || {});
  }, [stratifications]);

  if (!data) {
    return <FileUpload onFileUpload={handleFileUpload} error={error} isLoading={isLoading} />;
  }

  const getTotal = (c) => valueMode === 'outstanding' ? c.outstanding : c.originated;

  return (
    <div className="min-h-screen bg-gray-50 p-4">
      <div className="max-w-7xl mx-auto">
        <ControlPanel
          data={data}
          fxRate={fxRate} setFxRate={setFxRate}
          selectedDateField={selectedDateField} setSelectedDateField={setSelectedDateField}
          cohortsToShow={cohortsToShow} setCohortsToShow={setCohortsToShow}
          loanTypeFilter={loanTypeFilter} setLoanTypeFilter={setLoanTypeFilter}
          loanTypes={loanTypes}
          displayMode={displayMode} setDisplayMode={setDisplayMode}
          valueMode={valueMode} setValueMode={setValueMode}
          activeTab={activeTab} setActiveTab={setActiveTab}
          onFileUpload={handleFileUpload}
        />

        <SummaryCards totals={totals} />

        {activeTab === 'stratifications' && (
          <>
            <CohortTable stratifications={stratifications} />

            <DistributionTable
              title="Outstanding Balance by Cohort and DPD Bin"
              categoryLabel="DPD Bin"
              categories={DPD_BIN_KEYS}
              stratifications={stratifications}
              getCategoryData={(c, bin) => c.dpdBins[bin] || { amount: 0, count: 0 }}
              getTotal={getTotal}
              displayMode={displayMode}
            />

            <DelinquencyRatesTable stratifications={stratifications} />

            <DistributionTable
              title="Portfolio Distribution by New/Existing Customer"
              categoryLabel="Customer Type"
              categories={['New', 'Existing']}
              stratifications={stratifications}
              getCategoryData={(c, cat) => cat === 'New' ? c.newBorrowers : c.existingBorrowers}
              getTotal={getTotal}
              displayMode={displayMode}
            />

            <DistributionTable
              title="Portfolio Distribution by Original Term"
              categoryLabel="Term (months)"
              categories={TERM_BINS}
              stratifications={stratifications}
              getCategoryData={(c, bin) => c.byTerm[bin] || { amount: 0, count: 0 }}
              getTotal={getTotal}
              displayMode={displayMode}
            />

            <DistributionTable
              title="Portfolio Distribution by Repayment Type"
              categoryLabel="Type"
              categories={loanTypeCategories}
              stratifications={stratifications}
              getCategoryData={(c, type) => c.byLoanType[type] || { amount: 0, count: 0 }}
              getTotal={getTotal}
              displayMode={displayMode}
            />

            <DistributionTable
              title="Portfolio Distribution by Business Classification"
              categoryLabel="Classification"
              categories={businessClassCategories}
              stratifications={stratifications}
              getCategoryData={(c, cls) => c.byBusinessClass[cls] || { amount: 0, count: 0 }}
              getTotal={getTotal}
              displayMode={displayMode}
            />

            <DistributionTable
              title="Portfolio Distribution by Primary Industry"
              categoryLabel="Industry"
              categories={industryCategories}
              stratifications={stratifications}
              getCategoryData={(c, ind) => c.byIndustry[ind] || { amount: 0, count: 0 }}
              getTotal={getTotal}
              displayMode={displayMode}
            />

            <DistributionTable
              title="Portfolio Distribution by Region"
              categoryLabel="Region"
              categories={regionCategories}
              stratifications={stratifications}
              getCategoryData={(c, region) => c.byRegion[region] || { amount: 0, count: 0 }}
              getTotal={getTotal}
              displayMode={displayMode}
            />
          </>
        )}

        {activeTab === 'performance' && (
          <PerformanceSection
            stratifications={stratifications}
            hasPaymentData={!!data.fields.principalPaid}
          />
        )}

        {activeTab === 'rawdata' && (
          <RawDataTable headers={data.headers} rows={data.rows} />
        )}
      </div>
    </div>
  );
};

export default DataTapeAnalyzer;
