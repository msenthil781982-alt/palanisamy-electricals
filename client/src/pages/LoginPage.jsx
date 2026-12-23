import React, { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { Eye, EyeOff, Lock, Mail, User, Phone, Zap, ShieldCheck, BarChart3, Layers, Sun, Moon } from 'lucide-react';
import BrandLogo from '../assets/logo';
import { useAuth } from '../hooks/useAuth';
import { useTheme } from '../hooks/useTheme';
import { useToast } from '../hooks/useToast';

export function LoginPage() {
  const [mode, setMode] = useState('login'); // 'login' | 'register'
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPwd, setShowPwd] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const { login, register } = useAuth();
  const { isDark, toggleTheme } = useTheme();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const from = location.state?.from?.pathname || '/';

  const switchMode = (nextMode) => {
    setMode(nextMode);
    setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (mode === 'register') {
      if (!name.trim() || !email.trim() || !password) {
        setError('Please enter your name, email, and password.');
        return;
      }
      if (password.length < 6) {
        setError('Password must be at least 6 characters.');
        return;
      }
      setSubmitting(true);
      try {
        const user = await register({
          name: name.trim(),
          email: email.trim(),
          password,
          phone: phone.trim(),
        });
        toast.success(`Welcome, ${user.name}! Your account is ready.`);
        navigate(from, { replace: true });
      } catch (err) {
        setError(err.friendlyMessage || 'Registration failed. Please try again.');
      } finally {
        setSubmitting(false);
      }
      return;
    }

    if (!email.trim() || !password) {
      setError('Please enter both email and password.');
      return;
    }
    setSubmitting(true);
    try {
      const user = await login(email.trim(), password);
      toast.success(`Welcome back, ${user.name}!`);
      navigate(from, { replace: true });
    } catch (err) {
      setError(err.friendlyMessage || 'Login failed. Check your credentials.');
    } finally {
      setSubmitting(false);
    }
  };

  const fillDemo = (role) => {
    setMode('login');
    if (role === 'admin') {
      setEmail('admin@palanisammy.com');
      setPassword('Admin@123');
    } else {
      setEmail('staff@palanisammy.com');
      setPassword('Staff@123');
    }
    setError('');
  };

  return (
    <div className="min-h-screen flex flex-col lg:flex-row circuit-grid relative overflow-hidden">
      {/* Decorative theme toggle */}
      <button
        onClick={toggleTheme}
        className="absolute top-4 right-4 z-20 rounded-xl p-2.5 border border-slate-300 dark:border-cyan-400/20 bg-white/80 dark:bg-navy-850/80 backdrop-blur-md text-slate-700 dark:text-amber-400 hover:border-cyan-400/50 transition-colors"
        title="Toggle theme"
      >
        {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4 text-slate-700" />}
      </button>

      {/* Left Brand Showcase */}
      <div className="relative lg:w-[54%] flex flex-col justify-between p-8 sm:p-12 lg:p-16 bg-gradient-to-br from-navy-950 via-navy-900 to-navy-850 text-white overflow-hidden">
        {/* Electrical energy orbs */}
        <div className="absolute -top-32 -left-24 w-96 h-96 rounded-full bg-cyan-500/20 blur-[120px] pointer-events-none" />
        <div className="absolute bottom-0 right-0 w-96 h-96 rounded-full bg-violet-600/20 blur-[120px] pointer-events-none" />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 w-64 h-64 rounded-full bg-amber-500/10 blur-[100px] pointer-events-none" />

        <div className="relative z-10">
          <div className="flex items-center gap-3">
            <BrandLogo compact />
            <div>
              <div className="font-display font-bold tracking-[0.08em] text-xl text-white">
                PALANISAMMY
              </div>
              <div className="flex items-center gap-2 mt-0.5">
                <span className="h-[2px] w-4 rounded-full bg-gradient-to-r from-cyan-400 to-amber-400" />
                <span className="text-[11px] font-semibold tracking-[0.26em] text-cyan-400 uppercase">
                  Electricals
                </span>
              </div>
            </div>
          </div>
        </div>

        <div className="relative z-10 my-12 lg:my-0 max-w-xl">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-cyan-500/15 border border-cyan-400/30 text-cyan-300 text-xs font-semibold mb-6">
            <Zap className="w-3.5 h-3.5 text-amber-400" />
            Smart Electrical Inventory & Stock Control
          </div>
          <h1 className="font-display font-bold text-3xl sm:text-4xl lg:text-5xl leading-[1.12] tracking-tight">
            Power your entire shop with{' '}
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-cyan-300 via-sky-300 to-amber-300">
              precision stock intelligence
            </span>
          </h1>
          <p className="mt-5 text-slate-300/90 text-sm sm:text-base leading-relaxed">
            Real-time control over wires, cables, lighting, switchgear, fans, suppliers,
            and invoices — backed by atomic stock protection and live MongoDB persistence.
          </p>

          <div className="mt-9 grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            {[
              { icon: Layers, title: 'Zero Negative Stock', desc: 'Atomic guards on every sale' },
              { icon: BarChart3, title: 'Live Analytics', desc: 'Real DB charts & CSV reports' },
              { icon: ShieldCheck, title: 'Role Security', desc: 'JWT Admin & Staff access' },
            ].map((feat) => (
              <div
                key={feat.title}
                className="rounded-xl p-4 bg-white/[0.04] border border-cyan-400/15 backdrop-blur-sm"
              >
                <feat.icon className="w-5 h-5 text-cyan-400 mb-2" />
                <p className="text-xs font-semibold text-white">{feat.title}</p>
                <p className="text-[11px] text-slate-400 mt-0.5">{feat.desc}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="relative z-10 text-xs text-slate-500">
          &copy; {new Date().getFullYear()} PALANISAMMY ELECTRICALS &bull; Smart Retail Management
        </div>
      </div>

      {/* Right Login Card */}
      <div className="flex-1 flex items-center justify-center p-6 sm:p-10 bg-slate-100 dark:bg-navy-950">
        <div className="w-full max-w-md energy-card p-7 sm:p-9 border-cyan-400/20">
          <div className="mb-6">
            <h2 className="font-display font-bold text-2xl text-slate-900 dark:text-white">
              {mode === 'login' ? 'Sign in to Dashboard' : 'Create Account'}
            </h2>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
              {mode === 'login'
                ? 'Access your inventory, billing counter, and reports.'
                : 'Register a new account (first user becomes Admin).'}
            </p>
          </div>

          <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-slate-200/70 dark:bg-navy-900 border border-slate-300/70 dark:border-navy-700 mb-5">
            <button
              type="button"
              onClick={() => switchMode('login')}
              className={`py-2 rounded-lg text-xs font-semibold transition-all ${
                mode === 'login'
                  ? 'bg-cyan-400 text-navy-950 shadow'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => switchMode('register')}
              className={`py-2 rounded-lg text-xs font-semibold transition-all ${
                mode === 'register'
                  ? 'bg-cyan-400 text-navy-950 shadow'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              Register
            </button>
          </div>

          {error && (
            <div className="mb-5 rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-xs font-medium text-rose-600 dark:text-rose-300">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'register' && (
              <>
                <div>
                  <label className="field-label">Full Name</label>
                  <div className="relative">
                    <User className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                    <input
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Enter your full name"
                      className="field-input pl-10"
                      autoComplete="name"
                      required
                    />
                  </div>
                </div>
                <div>
                  <label className="field-label">Phone Number (Optional)</label>
                  <div className="relative">
                    <Phone className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                    <input
                      type="text"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+91 98422 00000"
                      className="field-input pl-10"
                      autoComplete="tel"
                    />
                  </div>
                </div>
              </>
            )}

            <div>
              <label className="field-label">Email Address</label>
              <div className="relative">
                <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@palanisammy.com"
                  className="field-input pl-10"
                  autoComplete="email"
                  required
                />
              </div>
            </div>

            <div>
              <label className="field-label">Password</label>
              <div className="relative">
                <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input
                  type={showPwd ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={mode === 'register' ? 'Minimum 6 characters' : 'Enter your password'}
                  className="field-input pl-10 pr-10"
                  autoComplete={mode === 'register' ? 'new-password' : 'current-password'}
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPwd((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-cyan-400"
                >
                  {showPwd ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="btn-primary w-full py-3 mt-2"
            >
              {submitting
                ? mode === 'register'
                  ? 'Creating Account...'
                  : 'Authenticating...'
                : mode === 'register'
                ? 'Create Account'
                : 'Sign In'}
            </button>
          </form>

          {/* Quick fill demo credentials */}
          <div className="mt-7 pt-6 border-t border-slate-200 dark:border-navy-700/80">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-3 text-center">
              Quick Fill Seeded Accounts
            </p>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => fillDemo('admin')}
                className="btn-secondary text-xs py-2 border-amber-500/30 hover:border-amber-400"
              >
                Admin Login
              </button>
              <button
                type="button"
                onClick={() => fillDemo('staff')}
                className="btn-secondary text-xs py-2 border-cyan-500/30 hover:border-cyan-400"
              >
                Staff Login
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default LoginPage;

