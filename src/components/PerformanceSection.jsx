import { useMemo } from 'react';
import {
  BarChart, Bar, LineChart, Line, AreaChart, Area,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
} from 'recharts';
import { fmt, pct } from '../utils/formatters';
import { PAR_FILTERS } from '../utils/cohortCalculations';
import ExportButton from './ExportButton';

export default function PerformanceSection({ stratifications, hasPaymentData }) {
  const collectionsData = useMemo(() => {
    if (!stratifications) return [];
    return stratifications.map(c => {
      const collected = c.originated - c.outstanding;
      const collectionPct = c.originated > 0 ? (collected / c.originated * 100) : 0;
      return {
        cohort: c.cohort,
        originated: c.originated,
        outstanding: c.outstanding,
        collected,
        collectionPct: parseFloat(collectionPct.toFixed(2)),
      };
    });
  }, [stratifications]);

  const moicData = useMemo(() => {
    if (!stratifications || !hasPaymentData) return [];
    return stratifications.map(c => {
      const totalInflows = c.principalPaid + c.interestPaid + c.feesPaid;
      const moic = c.originated > 0 ? totalInflows / c.originated : 0;
      return {
        cohort: c.cohort,
        originated: c.originated,
        totalInflows,
        moic: parseFloat(moic.toFixed(3)),
      };
    });
  }, [stratifications, hasPaymentData]);

  const nplData = useMemo(() => {
    if (!stratifications) return [];
    return stratifications.map(c => {
      const npl = Object.entries(c.dpdBins)
        .filter(([k]) => PAR_FILTERS['PAR 90+'](k))
        .reduce((s, [, v]) => s + v.amount, 0);
      const nplPct = c.originated > 0 ? (npl / c.originated * 100) : 0;
      return {
        cohort: c.cohort,
        originated: c.originated,
        nplAmount: npl,
        nplPct: parseFloat(nplPct.toFixed(2)),
      };
    });
  }, [stratifications]);

  const delinquencyData = useMemo(() => {
    if (!stratifications) return [];
    return stratifications.map(c => {
      const result = { cohort: c.cohort };
      for (const [label, filter] of Object.entries(PAR_FILTERS)) {
        if (!['PAR 30+', 'PAR 60+', 'PAR 90+'].includes(label)) continue;
        const par = Object.entries(c.dpdBins)
          .filter(([k]) => filter(k))
          .reduce((s, [, v]) => s + v.amount, 0);
        result[label] = c.originated > 0 ? parseFloat((par / c.originated * 100).toFixed(2)) : 0;
      }
      return result;
    });
  }, [stratifications]);

  if (!stratifications?.length) return null;

  return (
    <>
      {/* Collections Chart */}
      <div className="bg-white rounded-lg shadow p-6 mb-6">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-xl font-bold">Principal Collections % by Cohort</h2>
          <ExportButton
            getData={() => [
              ['Cohort', 'Originated', 'Outstanding', 'Collected', 'Collection %'],
              ...collectionsData.map(d => [d.cohort, d.originated, d.outstanding, d.collected, d.collectionPct + '%']),
            ]}
            filename="collections.csv"
          />
        </div>
        <ResponsiveContainer width="100%" height={300}>
          <BarChart data={collectionsData}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="cohort" fontSize={10} angle={-45} textAnchor="end" height={60} />
            <YAxis tickFormatter={(v) => `${v}%`} />
            <Tooltip formatter={(v, name) => name === 'collectionPct' ? `${v}%` : fmt(v)} labelStyle={{ fontWeight: 'bold' }} />
            <Bar dataKey="collectionPct" fill="#3b82f6" name="Collection %" />
          </BarChart>
        </ResponsiveContainer>
        <div className="overflow-x-auto mt-4">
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
              {collectionsData.map(d => (
                <tr key={d.cohort} className="border-b hover:bg-gray-50">
                  <td className="p-2 font-medium">{d.cohort}</td>
                  <td className="text-right p-2">{fmt(d.originated)}</td>
                  <td className="text-right p-2">{fmt(d.outstanding)}</td>
                  <td className="text-right p-2">{fmt(d.collected)}</td>
                  <td className="text-right p-2">{pct(d.collectionPct)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* MOIC Chart */}
      {hasPaymentData && moicData.length > 0 && (
        <div className="bg-white rounded-lg shadow p-6 mb-6">
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-xl font-bold">Yield by Cohort (MOIC)</h2>
            <ExportButton
              getData={() => [
                ['Cohort', 'Originated', 'Total Inflows', 'MOIC'],
                ...moicData.map(d => [d.cohort, d.originated, d.totalInflows, d.moic + 'x']),
              ]}
              filename="moic.csv"
            />
          </div>
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={moicData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="cohort" fontSize={10} angle={-45} textAnchor="end" height={60} />
              <YAxis tickFormatter={(v) => `${v}x`} />
              <Tooltip formatter={(v) => `${v}x`} labelStyle={{ fontWeight: 'bold' }} />
              <Line type="monotone" dataKey="moic" stroke="#10b981" strokeWidth={3} dot={{ r: 4 }} name="MOIC" />
            </LineChart>
          </ResponsiveContainer>
          <div className="overflow-x-auto mt-4">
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
                {moicData.map(d => (
                  <tr key={d.cohort} className="border-b hover:bg-gray-50">
                    <td className="p-2 font-medium">{d.cohort}</td>
                    <td className="text-right p-2">{fmt(d.originated)}</td>
                    <td className="text-right p-2">{fmt(d.totalInflows)}</td>
                    <td className="text-right p-2">{d.moic.toFixed(2)}x</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* NPL Rates Chart */}
      <div className="bg-white rounded-lg shadow p-6 mb-6">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-xl font-bold">Cohort NPL Rates (PAR 90+)</h2>
          <ExportButton
            getData={() => [
              ['Cohort', 'Originated', 'NPL Amount', 'NPL %'],
              ...nplData.map(d => [d.cohort, d.originated, d.nplAmount, d.nplPct + '%']),
            ]}
            filename="npl_rates.csv"
          />
        </div>
        <ResponsiveContainer width="100%" height={300}>
          <AreaChart data={nplData}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="cohort" fontSize={10} angle={-45} textAnchor="end" height={60} />
            <YAxis tickFormatter={(v) => `${v}%`} />
            <Tooltip formatter={(v) => `${v}%`} labelStyle={{ fontWeight: 'bold' }} />
            <Area type="monotone" dataKey="nplPct" stroke="#ef4444" fill="#ef4444" fillOpacity={0.2} strokeWidth={3} dot={{ r: 4 }} name="NPL %" />
          </AreaChart>
        </ResponsiveContainer>
        <div className="overflow-x-auto mt-4">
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
              {nplData.map(d => (
                <tr key={d.cohort} className="border-b hover:bg-gray-50">
                  <td className="p-2 font-medium">{d.cohort}</td>
                  <td className="text-right p-2">{fmt(d.originated)}</td>
                  <td className="text-right p-2">{fmt(d.nplAmount)}</td>
                  <td className="text-right p-2">{pct(d.nplPct)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Delinquency Trend Chart */}
      <div className="bg-white rounded-lg shadow p-6">
        <h2 className="text-xl font-bold mb-4">Delinquency Rates Trend by Cohort</h2>
        <ResponsiveContainer width="100%" height={300}>
          <LineChart data={delinquencyData}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="cohort" fontSize={10} angle={-45} textAnchor="end" height={60} />
            <YAxis tickFormatter={(v) => `${v}%`} />
            <Tooltip formatter={(v) => `${v}%`} labelStyle={{ fontWeight: 'bold' }} />
            <Legend />
            <Line type="monotone" dataKey="PAR 30+" stroke="#f59e0b" strokeWidth={2} dot={{ r: 3 }} />
            <Line type="monotone" dataKey="PAR 60+" stroke="#ef4444" strokeWidth={2} dot={{ r: 3 }} />
            <Line type="monotone" dataKey="PAR 90+" stroke="#dc2626" strokeWidth={2} dot={{ r: 3 }} />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </>
  );
}
