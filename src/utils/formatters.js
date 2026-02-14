const currencyFormatter = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  minimumFractionDigits: 0,
  maximumFractionDigits: 0,
});

export function fmt(val) {
  return currencyFormatter.format(val || 0);
}

export function pct(val) {
  return (val || 0).toFixed(2) + '%';
}

export function formatRate(rate, isPercentageFormat) {
  if (isPercentageFormat) {
    return rate.toFixed(2) + '%';
  }
  return (rate * 100).toFixed(2) + '%';
}

export function getDisplayValue(amount, count, total, displayMode) {
  if (displayMode === 'amount') {
    return fmt(amount);
  } else if (displayMode === 'count') {
    return count;
  }
  return pct(total > 0 ? (amount / total) * 100 : 0);
}
