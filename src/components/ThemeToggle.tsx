import React from 'react';
import { Moon, Sun } from 'lucide-react';

interface ThemeToggleProps {
  theme: 'light' | 'dark';
  setTheme: (theme: 'light' | 'dark') => void;
}

export function ThemeToggle({ theme, setTheme }: ThemeToggleProps) {
  return (
    <button
      onClick={() => setTheme(theme === 'light' ? 'dark' : 'light')}
      className="relative flex h-10 w-20 items-center rounded-full bg-slate-200 p-1 transition-all duration-500 hover:scale-105 active:scale-95 dark:bg-slate-800"
      aria-label="Toggle theme"
    >
      <div
        className={`flex h-8 w-8 items-center justify-center rounded-full transition-all duration-500 shadow-lg ${
          theme === 'light' 
            ? 'translate-x-0 bg-white text-amber-500' 
            : 'translate-x-10 bg-slate-900 text-blue-400'
        }`}
      >
        {theme === 'light' ? <Sun size={18} /> : <Moon size={18} />}
      </div>
      <div className={`absolute right-3 top-1/2 -translate-y-1/2 text-[10px] font-bold uppercase tracking-wider transition-opacity duration-300 ${theme === 'light' ? 'opacity-100 text-slate-500' : 'opacity-0'}`}>
        Light
      </div>
      <div className={`absolute left-3 top-1/2 -translate-y-1/2 text-[10px] font-bold uppercase tracking-wider transition-opacity duration-300 ${theme === 'dark' ? 'opacity-100 text-slate-400' : 'opacity-0'}`}>
        Dark
      </div>
    </button>
  );
}
