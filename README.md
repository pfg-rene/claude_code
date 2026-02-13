# Data Tape Analyzer

A client-side React web application for analyzing loan portfolio data. Upload CSV/TXT files containing loan data to view portfolio stratifications and performance metrics — all processing happens in the browser with no backend required.

## Getting Started

### Prerequisites

- [Node.js](https://nodejs.org/) (v18 or later recommended)

### Installation

```bash
npm install
```

### Running the App

```bash
npm run dev
```

Then open your browser to **http://localhost:5173**.

### Production Build

```bash
npm run build
npm run preview
```

## Usage

1. **Upload** a CSV or TXT file containing loan portfolio data.
2. **Configure** analysis settings:
   - FX Rate to USD
   - Cohort Date Field
   - Number of cohorts (1–24)
   - Loan type filter
   - Display mode (Amount, # of Loans, or % of Column)
   - Value mode (Outstanding Balance vs Originated Balance)
3. **Analyze** results across two tabs:
   - **Portfolio Stratifications** — breakdowns by cohort, loan type, industry, region, business classification, and term
   - **Portfolio Performance** — collections, yield (MOIC), NPL rates, and delinquency trends

## Tech Stack

- [React](https://react.dev/) with [Vite](https://vite.dev/)
- [Recharts](https://recharts.org/) for data visualization
- [Papa Parse](https://www.papaparse.com/) for CSV parsing
- [Tailwind CSS](https://tailwindcss.com/) for styling
