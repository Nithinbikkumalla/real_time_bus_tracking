import React, { useState } from 'react';
import { Lock, LogIn, Shield, Eye, EyeOff, AlertTriangle } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export function AdminLogin({ theme }: { theme: 'light' | 'dark' }) {
  const { login } = useAuth();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isShaking, setIsShaking] = useState(false);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!username.trim() || !password.trim()) {
      setError('Please enter both username and password');
      triggerShake();
      return;
    }
    const success = login(username, password);
    if (!success) {
      setError('Invalid credentials. Try admin / admin');
      triggerShake();
    }
  }

  function triggerShake() {
    setIsShaking(true);
    setTimeout(() => setIsShaking(false), 600);
  }

  const isDark = theme === 'dark';

  return (
    <div className="flex min-h-screen items-center justify-center px-4">
      <div
        className={`w-full max-w-md overflow-hidden rounded-[2.5rem] border shadow-2xl transition-all duration-500 ${
          isDark
            ? 'border-slate-800 bg-slate-900/90 shadow-black/40'
            : 'border-white/60 bg-white/80 shadow-blue-900/10'
        }`}
        style={{
          backdropFilter: 'blur(24px)',
          animation: isShaking ? 'admin-shake 0.6s ease-in-out' : undefined,
        }}
      >
        {/* Header */}
        <div
          className={`relative overflow-hidden px-8 pb-8 pt-10 ${
            isDark
              ? 'bg-gradient-to-br from-blue-600/20 via-slate-900/0 to-purple-600/10'
              : 'bg-gradient-to-br from-blue-50 via-white to-indigo-50'
          }`}
        >
          <div className="absolute -right-6 -top-6 h-28 w-28 rounded-full bg-blue-500/10 blur-2xl" />
          <div className="absolute -left-4 bottom-0 h-20 w-20 rounded-full bg-indigo-500/10 blur-2xl" />

          <div className="relative z-10 flex flex-col items-center gap-4 text-center">
            <div
              className={`flex h-20 w-20 items-center justify-center rounded-[1.5rem] border shadow-lg ${
                isDark
                  ? 'border-blue-500/30 bg-blue-600/20 text-blue-400 shadow-blue-500/20'
                  : 'border-blue-200 bg-blue-600 text-white shadow-blue-600/30'
              }`}
            >
              <Shield size={36} strokeWidth={1.5} />
            </div>
            <div>
              <h1 className={`text-2xl font-black tracking-tight ${isDark ? 'text-white' : 'text-slate-950'}`}>
                Admin Portal
              </h1>
              <p className={`mt-1 text-sm ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                Sign in to access the control panel
              </p>
            </div>
          </div>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-5 px-8 pb-10 pt-6">
          <div className="space-y-2">
            <label className={`block pl-1 text-sm font-semibold ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
              Username
            </label>
            <div className="relative">
              <input
                type="text"
                value={username}
                onChange={(e) => { setUsername(e.target.value); setError(null); }}
                placeholder="Enter username"
                className={`w-full rounded-2xl border px-5 py-4 pl-12 text-sm outline-none transition-all duration-300 focus:ring-4 ${
                  isDark
                    ? 'border-slate-700 bg-slate-800/60 text-white placeholder:text-slate-500 focus:border-blue-500 focus:ring-blue-500/10'
                    : 'border-slate-200 bg-white/50 text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:ring-blue-600/5'
                }`}
                autoComplete="off"
              />
              <Lock
                size={16}
                className={`absolute left-4 top-1/2 -translate-y-1/2 ${isDark ? 'text-slate-500' : 'text-slate-400'}`}
              />
            </div>
          </div>

          <div className="space-y-2">
            <label className={`block pl-1 text-sm font-semibold ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
              Password
            </label>
            <div className="relative">
              <input
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => { setPassword(e.target.value); setError(null); }}
                placeholder="Enter password"
                className={`w-full rounded-2xl border px-5 py-4 pl-12 pr-12 text-sm outline-none transition-all duration-300 focus:ring-4 ${
                  isDark
                    ? 'border-slate-700 bg-slate-800/60 text-white placeholder:text-slate-500 focus:border-blue-500 focus:ring-blue-500/10'
                    : 'border-slate-200 bg-white/50 text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:ring-blue-600/5'
                }`}
                autoComplete="off"
              />
              <Lock
                size={16}
                className={`absolute left-4 top-1/2 -translate-y-1/2 ${isDark ? 'text-slate-500' : 'text-slate-400'}`}
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className={`absolute right-4 top-1/2 -translate-y-1/2 ${isDark ? 'text-slate-500 hover:text-slate-300' : 'text-slate-400 hover:text-slate-600'} transition-colors`}
              >
                {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </div>

          {error && (
            <div className="flex items-center gap-2 rounded-xl bg-rose-50 px-4 py-3 text-sm font-semibold text-rose-600 border border-rose-100">
              <AlertTriangle size={16} />
              {error}
            </div>
          )}

          <button
            type="submit"
            className="flex w-full items-center justify-center gap-3 rounded-2xl bg-blue-600 px-6 py-4 text-sm font-bold text-white transition-all duration-300 hover:bg-blue-700 hover:shadow-lg hover:shadow-blue-600/20 active:scale-[0.98]"
          >
            <LogIn size={18} />
            Sign In to Dashboard
          </button>

          <div className={`text-center text-xs ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>
            Protected area · Authorized personnel only
          </div>
        </form>
      </div>
    </div>
  );
}
