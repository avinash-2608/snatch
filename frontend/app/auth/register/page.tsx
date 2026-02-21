'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { motion, AnimatePresence } from 'framer-motion';
import { Eye, EyeOff, Mail, Lock, User, MapPin, ArrowRight, Check } from 'lucide-react';
import { authApi, userApi } from '@/lib/api';
import { useAuthStore } from '@/lib/store';
import toast from 'react-hot-toast';

const CATEGORIES = [
  '🍕 Food & Dining', '👗 Fashion', '📱 Electronics', '💄 Beauty & Wellness',
  '🏋 Fitness', '✈️ Travel', '🛋 Home & Decor', '🛒 Grocery',
  '🎮 Entertainment', '💊 Healthcare', '🎓 Education', '🚗 Automotive',
];

const STRENGTH_LABELS = ['', 'Weak', 'Fair', 'Good', 'Strong'];
const STRENGTH_COLORS = ['', '#F43F5E', '#F59E0B', '#0D9488', '#0D9488'];

function getPasswordStrength(password: string): number {
  let score = 0;
  if (password.length >= 8) score++;
  if (/[A-Z]/.test(password)) score++;
  if (/\d/.test(password)) score++;
  if (/[^A-Za-z\d]/.test(password)) score++;
  return score;
}

export default function RegisterPage() {
  const router = useRouter();
  const { setAuth } = useAuthStore();
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({ name: '', email: '', password: '', confirmPassword: '' });
  const [selectedCats, setSelectedCats] = useState<string[]>([]);
  const [showPass, setShowPass] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [createdUser, setCreatedUser] = useState<any>(null);

  const strength = getPasswordStrength(form.password);

  const validateStep1 = () => {
    const errs: Record<string, string> = {};
    if (!form.name.trim() || form.name.length < 2) errs.name = 'Name must be at least 2 characters';
    if (!form.email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) errs.email = 'Valid email required';
    if (strength < 3) errs.password = 'Password must be stronger (add uppercase, number, special character)';
    if (form.password !== form.confirmPassword) errs.confirmPassword = 'Passwords do not match';
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleStep1 = async () => {
    if (!validateStep1()) return;
    setLoading(true);
    try {
      const { data } = await authApi.register({ name: form.name, email: form.email, password: form.password });
      setCreatedUser(data);
      setStep(2);
    } catch (err: any) {
      toast.error(err?.response?.data?.error || 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  const handleFinish = async () => {
    if (selectedCats.length < 3) { toast.error('Select at least 3 categories'); return; }
    setLoading(true);
    try {
      // Temporarily set auth to make the preferences request
      if (createdUser) {
        setAuth(createdUser.user, createdUser.accessToken, createdUser.refreshToken);
        await userApi.setPreferences(selectedCats.map(c => c.replace(/^[^\s]+ /, '')));
      }
      toast.success(`Welcome to GeoOffer, ${form.name.split(' ')[0]}! 🎉`);
      router.push('/feed');
    } catch (err: any) {
      // Even if preferences fail, take user to feed
      router.push('/feed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-10 relative overflow-hidden" style={{ background: 'var(--bg-base)' }}>
      <div className="mesh-orb-amber" style={{ top: '-8rem', right: '-4rem', opacity: 0.2 }} />
      <div className="mesh-orb-teal" style={{ bottom: '-6rem', left: '-6rem', opacity: 0.15 }} />

      <motion.div className="w-full max-w-md relative z-10">
        {/* Header */}
        <div className="text-center mb-8">
          <Link href="/" className="inline-flex items-center gap-2 mb-6">
            <span className="font-heading font-black text-2xl text-[var(--brand-amber)]">GeoOffer</span>
          </Link>
          <h1 className="font-display font-bold text-3xl text-[var(--text-primary)] mb-2">
            {step === 1 ? 'Create your account' : 'What are you into?'}
          </h1>
          <p className="font-body text-[var(--text-secondary)]">
            {step === 1 ? 'Start discovering local deals in minutes' : 'Pick at least 3 so we can personalize your feed'}
          </p>
        </div>

        {/* Step indicator */}
        <div className="flex items-center gap-2 mb-8">
          {[1, 2].map((s) => (
            <div key={s} className={`flex-1 h-1.5 rounded-full transition-all duration-500 ${s <= step ? 'bg-[var(--brand-amber)]' : 'bg-[var(--border-subtle)]'}`} />
          ))}
        </div>

        <AnimatePresence mode="wait">
          {step === 1 && (
            <motion.div key="step1" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}
              className="card rounded-3xl p-8" style={{ background: 'var(--bg-surface)' }}>
              <div className="space-y-5">
                {/* Name */}
                <div>
                  <label className="block font-body font-semibold text-sm text-[var(--text-secondary)] mb-1.5">Full Name</label>
                  <div className="relative">
                    <User size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" />
                    <input type="text" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })}
                      className={`input-field pl-11 pr-4 py-3.5 rounded-xl ${errors.name ? 'border-[var(--brand-rose)]' : ''}`}
                      placeholder="Aarav Sharma" />
                  </div>
                  {errors.name && <p className="font-body text-xs text-[var(--brand-rose)] mt-1">{errors.name}</p>}
                </div>

                {/* Email */}
                <div>
                  <label className="block font-body font-semibold text-sm text-[var(--text-secondary)] mb-1.5">Email</label>
                  <div className="relative">
                    <Mail size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" />
                    <input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })}
                      className={`input-field pl-11 pr-4 py-3.5 rounded-xl ${errors.email ? 'border-[var(--brand-rose)]' : ''}`}
                      placeholder="you@example.com" />
                  </div>
                  {errors.email && <p className="font-body text-xs text-[var(--brand-rose)] mt-1">{errors.email}</p>}
                </div>

                {/* Password */}
                <div>
                  <label className="block font-body font-semibold text-sm text-[var(--text-secondary)] mb-1.5">Password</label>
                  <div className="relative">
                    <Lock size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" />
                    <input type={showPass ? 'text' : 'password'} value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })}
                      className={`input-field pl-11 pr-12 py-3.5 rounded-xl ${errors.password ? 'border-[var(--brand-rose)]' : ''}`}
                      placeholder="Min 8 chars, include uppercase & number" />
                    <button type="button" onClick={() => setShowPass(!showPass)}
                      className="absolute right-4 top-1/2 -translate-y-1/2 text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors">
                      {showPass ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </div>
                  {/* Strength meter */}
                  {form.password && (
                    <div className="mt-2">
                      <div className="flex gap-1 mb-1">
                        {[1,2,3,4].map((n) => (
                          <div key={n} className="flex-1 h-1 rounded-full transition-all duration-300"
                            style={{ background: n <= strength ? STRENGTH_COLORS[strength] : 'var(--border-subtle)' }} />
                        ))}
                      </div>
                      <p className="font-body text-[10px]" style={{ color: STRENGTH_COLORS[strength] }}>
                        {STRENGTH_LABELS[strength]}
                      </p>
                    </div>
                  )}
                  {errors.password && <p className="font-body text-xs text-[var(--brand-rose)] mt-1">{errors.password}</p>}
                </div>

                {/* Confirm Password */}
                <div>
                  <label className="block font-body font-semibold text-sm text-[var(--text-secondary)] mb-1.5">Confirm Password</label>
                  <div className="relative">
                    <Lock size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" />
                    <input type="password" value={form.confirmPassword} onChange={(e) => setForm({ ...form, confirmPassword: e.target.value })}
                      className={`input-field pl-11 pr-4 py-3.5 rounded-xl ${errors.confirmPassword ? 'border-[var(--brand-rose)]' : ''}`}
                      placeholder="Repeat your password" />
                    {form.confirmPassword && form.password === form.confirmPassword && (
                      <Check size={16} className="absolute right-4 top-1/2 -translate-y-1/2" style={{ color: 'var(--brand-teal)' }} />
                    )}
                  </div>
                  {errors.confirmPassword && <p className="font-body text-xs text-[var(--brand-rose)] mt-1">{errors.confirmPassword}</p>}
                </div>

                <button onClick={handleStep1} disabled={loading}
                  className="btn-primary w-full py-4 rounded-2xl text-base mt-2 disabled:opacity-70">
                  {loading ? (
                    <span className="flex items-center justify-center gap-2">
                      <span className="w-4 h-4 rounded-full border-2 border-white border-t-transparent animate-spin" />
                      Creating account...
                    </span>
                  ) : (
                    <span className="flex items-center justify-center gap-2">Continue <ArrowRight size={16} /></span>
                  )}
                </button>
              </div>
              <p className="text-center font-body text-sm text-[var(--text-muted)] mt-5">
                Already have an account?{' '}
                <Link href="/auth/login" className="text-[var(--brand-amber)] font-semibold hover:underline">Sign in →</Link>
              </p>
            </motion.div>
          )}

          {step === 2 && (
            <motion.div key="step2" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}>
              <div className="grid grid-cols-2 gap-2 mb-6">
                {CATEGORIES.map((cat) => {
                  const isSelected = selectedCats.includes(cat);
                  return (
                    <motion.button
                      key={cat}
                      onClick={() => setSelectedCats(p => p.includes(cat) ? p.filter(c => c !== cat) : [...p, cat])}
                      whileTap={{ scale: 0.96 }}
                      className="relative px-4 py-3 rounded-2xl text-sm font-body font-medium text-left transition-all duration-200"
                      style={{
                        background: isSelected ? 'var(--brand-amber-lt)' : 'var(--bg-surface)',
                        border: `2px solid ${isSelected ? 'var(--brand-amber)' : 'var(--border-subtle)'}`,
                        color: isSelected ? 'var(--brand-amber-dk)' : 'var(--text-secondary)',
                      }}
                    >
                      {isSelected && (
                        <motion.div
                          initial={{ scale: 0 }}
                          animate={{ scale: 1 }}
                          className="absolute top-2 right-2 w-4 h-4 rounded-full flex items-center justify-center"
                          style={{ background: 'var(--brand-amber)' }}
                        >
                          <Check size={9} className="text-white" />
                        </motion.div>
                      )}
                      {cat}
                    </motion.button>
                  );
                })}
              </div>

              <div className="text-center mb-4">
                <span className="font-mono text-sm font-bold" style={{ color: selectedCats.length >= 3 ? 'var(--brand-teal)' : 'var(--text-muted)' }}>
                  {selectedCats.length} selected {selectedCats.length < 3 ? `(${3 - selectedCats.length} more needed)` : '✓ Ready!'}
                </span>
              </div>

              <button onClick={handleFinish} disabled={selectedCats.length < 3 || loading}
                className="btn-primary w-full py-4 rounded-2xl text-base disabled:opacity-50">
                {loading ? 'Setting up your feed...' : '🚀 Start Discovering →'}
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </div>
  );
}
