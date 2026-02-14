export function detectDelimiter(firstLine) {
  const tabCount = (firstLine.match(/\t/g) || []).length;
  const commaCount = (firstLine.match(/,/g) || []).length;
  return tabCount > commaCount ? '\t' : ',';
}

export function parseLine(line, delimiter) {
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
}

export function parseCSV(text, maxRows = 100000) {
  const lines = text.split('\n').filter(line => line.trim());
  const delimiter = detectDelimiter(lines[0]);
  const headers = parseLine(lines[0], delimiter);

  const rows = [];
  for (let i = 1; i < lines.length && i <= maxRows; i++) {
    const values = parseLine(lines[i], delimiter);
    const row = {};
    headers.forEach((header, idx) => {
      row[header] = values[idx] || '';
    });
    rows.push(row);
  }

  return { headers, rows };
}

export function detectFields(headers) {
  return {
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
}
