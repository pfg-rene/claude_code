import { fmt } from '../utils/formatters';

export default function SummaryCards({ totals }) {
  const cards = [
    { label: 'Total Outstanding', value: fmt(totals.outstanding) },
    { label: 'Total Originated', value: fmt(totals.originated) },
    { label: 'Total Borrowers', value: totals.borrowers.toLocaleString() },
    { label: 'Total Loans', value: totals.loans.toLocaleString() },
  ];

  return (
    <div className="grid grid-cols-4 gap-4 mb-6">
      {cards.map(card => (
        <div key={card.label} className="bg-white rounded-lg shadow p-4">
          <div className="text-sm text-gray-600">{card.label}</div>
          <div className="text-2xl font-bold">{card.value}</div>
        </div>
      ))}
    </div>
  );
}
