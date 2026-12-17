import React from 'react';

interface HeaderProps {
  onSaveScenario: () => void;
}

export const Header: React.FC<HeaderProps> = ({ onSaveScenario }) => {
  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-slate-950/95 backdrop-blur-sm">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 h-14 sm:h-16 flex items-center justify-between gap-4 sm:gap-8">
        <a
          href="#calculator"
          className="text-base sm:text-lg font-bold tracking-tight text-slate-900 dark:text-slate-100 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 rounded-sm"
        >
          Meridian SWP
        </a>

        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600 dark:text-slate-400"
        >
          <a
            href="#calculator"
            className="hover:text-slate-900 dark:hover:text-slate-100 transition-colors whitespace-nowrap shrink-0 py-1 border-b border-transparent hover:border-slate-300 dark:hover:border-slate-700"
          >
            Calculator
          </a>
          <a
            href="#projections"
            className="hover:text-slate-900 dark:hover:text-slate-100 transition-colors whitespace-nowrap shrink-0 py-1 border-b border-transparent hover:border-slate-300 dark:hover:border-slate-700"
          >
            Projections
          </a>
          <a
            href="#schedule"
            className="hover:text-slate-900 dark:hover:text-slate-100 transition-colors whitespace-nowrap shrink-0 py-1 border-b border-transparent hover:border-slate-300 dark:hover:border-slate-700"
          >
            Schedule
          </a>
          <a
            href="#saved-plans"
            className="hover:text-slate-900 dark:hover:text-slate-100 transition-colors whitespace-nowrap shrink-0 py-1 border-b border-transparent hover:border-slate-300 dark:hover:border-slate-700"
          >
            Saved Plans
          </a>
        </nav>

        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={onSaveScenario}
            className="px-3.5 sm:px-4 py-2 text-xs sm:text-sm font-medium text-white bg-teal-700 hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-500 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-slate-950"
          >
            Save Scenario
          </button>
        </div>
      </div>
    </header>
  );
};
