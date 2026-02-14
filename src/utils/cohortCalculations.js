export const DPD_BIN_KEYS = [
  '0. Current',
  '1. 1-13 DPD',
  '2. 14-29 DPD',
  '3. 30-59 DPD',
  '4. 60-89 DPD',
  '5. 90-119 DPD',
  '6. 120-149 DPD',
  '7. 150-179 DPD',
  '8. 180+ DPD',
];

export function getDpdBin(dpd) {
  if (dpd === 0) return '0. Current';
  if (dpd <= 13) return '1. 1-13 DPD';
  if (dpd <= 29) return '2. 14-29 DPD';
  if (dpd <= 59) return '3. 30-59 DPD';
  if (dpd <= 89) return '4. 60-89 DPD';
  if (dpd <= 119) return '5. 90-119 DPD';
  if (dpd <= 149) return '6. 120-149 DPD';
  if (dpd <= 179) return '7. 150-179 DPD';
  return '8. 180+ DPD';
}

export const PAR_FILTERS = {
  'PAR 14+': (k) => !k.startsWith('0.') && !k.startsWith('1.'),
  'PAR 30+': (k) => !k.startsWith('0.') && !k.startsWith('1.') && !k.startsWith('2.'),
  'PAR 60+': (k) => ['4.', '5.', '6.', '7.', '8.'].some(p => k.startsWith(p)),
  'PAR 90+': (k) => ['5.', '6.', '7.', '8.'].some(p => k.startsWith(p)),
  'PAR 120+': (k) => ['6.', '7.', '8.'].some(p => k.startsWith(p)),
  'PAR 180+': (k) => k.startsWith('8.'),
};

export const TERM_BINS = ['1-3', '4-6', '7-9', '10-12', '13-24', '>24'];

export function getTermBin(term) {
  if (term <= 3) return '1-3';
  if (term <= 6) return '4-6';
  if (term <= 9) return '7-9';
  if (term <= 12) return '10-12';
  if (term <= 24) return '13-24';
  return '>24';
}

export function getCohort(dateStr) {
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
}

function makeDpdBins() {
  const bins = {};
  for (const key of DPD_BIN_KEYS) {
    bins[key] = { amount: 0, count: 0 };
  }
  return bins;
}

function incDistribution(map, key, amount) {
  if (!map[key]) map[key] = { amount: 0, count: 0 };
  map[key].amount += amount;
  map[key].count += 1;
}

export function computeCohorts(rows, fields, { fxRate, valueMode, dateField }) {
  const filteredRows = rows;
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

  // Second pass: aggregate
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
        interestRateCount: 0,
        termSum: 0,
        termWeighted: 0,
        principalPaid: 0,
        interestPaid: 0,
        feesPaid: 0,
        dpdBins: makeDpdBins(),
        newBorrowers: { amount: 0, count: 0 },
        existingBorrowers: { amount: 0, count: 0 },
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
    const valueToUse = valueMode === 'outstanding' ? outstanding : originated;

    c.outstanding += outstanding;
    c.originated += originated;
    c.loans += 1;
    c.loanSizes.push(originated);

    if (customerId) {
      c.borrowers.add(customerId);
      c.borrowerOutstanding[customerId] = (c.borrowerOutstanding[customerId] || 0) + outstanding;

      if (borrowerFirstLoan[customerId] === cohort) {
        c.newBorrowers.amount += originated;
        c.newBorrowers.count += 1;
      } else {
        c.existingBorrowers.amount += originated;
        c.existingBorrowers.count += 1;
      }
    }

    if (interestRate > 0) {
      c.interestRateSum += interestRate;
      c.interestRateWeighted += interestRate * originated;
      c.interestRateCount += 1;
    }

    if (term > 0) {
      c.termSum += term;
      c.termWeighted += term * originated;
    }

    if (fields.principalPaid) c.principalPaid += parseFloat(row[fields.principalPaid]?.replace(/,/g, '') || 0) * fxRate;
    if (fields.interestPaid) c.interestPaid += parseFloat(row[fields.interestPaid]?.replace(/,/g, '') || 0) * fxRate;
    if (fields.feesPaid) c.feesPaid += parseFloat(row[fields.feesPaid]?.replace(/,/g, '') || 0) * fxRate;

    // DPD bins
    const bin = getDpdBin(dpd);
    c.dpdBins[bin].amount += valueToUse;
    c.dpdBins[bin].count += 1;

    // Distributions — all track { amount, count }
    const region = row[fields.region] || 'Unknown';
    const industry = row[fields.industry] || 'Unknown';
    const subindustry = row[fields.subindustry] || 'Unknown';
    const loanType = row[fields.loanType] || 'Unknown';
    const businessClass = row[fields.businessClass] || 'Unknown';
    const termBin = getTermBin(term);

    incDistribution(c.byRegion, region, originated);
    incDistribution(c.byIndustry, industry, originated);
    incDistribution(c.bySubindustry, subindustry, originated);
    incDistribution(c.byLoanType, loanType, originated);
    incDistribution(c.byBusinessClass, businessClass, originated);
    incDistribution(c.byTerm, termBin, originated);
  });

  const cohorts = Object.values(cohortMap).sort((a, b) => a.cohort.localeCompare(b.cohort));

  // Detect interest rate format
  const avgRate = cohorts.reduce((sum, c) => sum + (c.interestRateCount > 0 ? c.interestRateSum / c.interestRateCount : 0), 0) / (cohorts.length || 1);
  const isPercentageFormat = avgRate > 1;
  cohorts.forEach(c => {
    c.isPercentageFormat = isPercentageFormat;
  });

  return cohorts;
}
