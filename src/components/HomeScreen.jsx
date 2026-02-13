import React from 'react';
import { Upload, BarChart3, TrendingUp, PieChart, FileSpreadsheet, ArrowRight } from 'lucide-react';

export default function HomeScreen({ onNavigate }) {
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-blue-950 to-slate-900 text-white">
      {/* Header */}
      <header className="border-b border-white/10">
        <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-blue-500 flex items-center justify-center">
              <BarChart3 className="w-5 h-5 text-white" />
            </div>
            <span className="text-lg font-semibold tracking-tight">DataTape Analyzer</span>
          </div>
          <button
            onClick={() => onNavigate('analyzer')}
            className="px-4 py-2 bg-blue-600 hover:bg-blue-500 rounded-lg text-sm font-medium transition-colors cursor-pointer"
          >
            Open Analyzer
          </button>
        </div>
      </header>

      {/* Hero */}
      <section className="max-w-6xl mx-auto px-6 pt-20 pb-16">
        <h1 className="text-4xl md:text-5xl font-bold leading-tight mb-4">
          Portfolio analysis,<br />
          <span className="text-blue-400">simplified.</span>
        </h1>
        <p className="text-lg text-slate-400 max-w-xl mb-8">
          Upload your loan data tape and get instant stratification breakdowns,
          cohort performance tracking, and delinquency analysis.
        </p>
        <button
          onClick={() => onNavigate('analyzer')}
          className="inline-flex items-center gap-2 px-6 py-3 bg-blue-600 hover:bg-blue-500 rounded-lg text-base font-medium transition-colors cursor-pointer"
        >
          Get Started <ArrowRight className="w-4 h-4" />
        </button>
      </section>

      {/* Feature cards */}
      <section className="max-w-6xl mx-auto px-6 pb-20">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <FeatureCard
            icon={<FileSpreadsheet className="w-6 h-6 text-blue-400" />}
            title="CSV Upload"
            description="Drag-and-drop CSV or TSV files with automatic delimiter detection and up to 100k rows."
          />
          <FeatureCard
            icon={<PieChart className="w-6 h-6 text-emerald-400" />}
            title="Stratifications"
            description="Break down your portfolio by region, industry, loan type, term buckets, and more."
          />
          <FeatureCard
            icon={<TrendingUp className="w-6 h-6 text-amber-400" />}
            title="Performance Tracking"
            description="Monitor principal collections, yield, NPL rates, and delinquency trends across cohorts."
          />
        </div>
      </section>

      {/* How it works */}
      <section className="border-t border-white/10">
        <div className="max-w-6xl mx-auto px-6 py-16">
          <h2 className="text-2xl font-bold mb-10 text-center">How it works</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <Step number="1" title="Upload your data tape" description="Select a CSV or TSV file containing your loan-level data." />
            <Step number="2" title="Configure parameters" description="Set your FX rate, cohort window, and choose filters for loan type." />
            <Step number="3" title="Explore insights" description="View stratification tables, vintage curves, and performance charts instantly." />
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-white/10">
        <div className="max-w-6xl mx-auto px-6 py-6 text-center text-sm text-slate-500">
          DataTape Analyzer &mdash; Built with React &amp; Tailwind CSS
        </div>
      </footer>
    </div>
  );
}

function FeatureCard({ icon, title, description }) {
  return (
    <div className="rounded-xl border border-white/10 bg-white/5 p-6 hover:bg-white/10 transition-colors">
      <div className="mb-4">{icon}</div>
      <h3 className="text-base font-semibold mb-2">{title}</h3>
      <p className="text-sm text-slate-400 leading-relaxed">{description}</p>
    </div>
  );
}

function Step({ number, title, description }) {
  return (
    <div className="text-center">
      <div className="w-10 h-10 rounded-full bg-blue-600 flex items-center justify-center mx-auto mb-4 text-sm font-bold">
        {number}
      </div>
      <h3 className="text-base font-semibold mb-2">{title}</h3>
      <p className="text-sm text-slate-400">{description}</p>
    </div>
  );
}
