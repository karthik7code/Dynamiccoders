import React, { useState, useEffect } from 'react';
import {
  Shield,
  Mail,
  Lock,
  CheckCircle2,
  Smartphone,
  Eye,
  EyeOff,
  AlertTriangle,
  ArrowLeft,
  RefreshCw,
  Globe,
} from 'lucide-react';
import type { AdminUser } from '../../types';
import { JanAiLogo } from '../JanAiLogo';

interface AdminLoginPageProps {
  onLoginSuccess: (token: string, admin: AdminUser) => void;
  onBackToCitizen: () => void;
}

export const AdminLoginPage: React.FC<AdminLoginPageProps> = ({ onLoginSuccess, onBackToCitizen }) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [require2FA, setRequire2FA] = useState(false);
  const [twoFaStep, setTwoFaStep] = useState(false);
  const [twoFaCode, setTwoFaCode] = useState('');
  const [twoFaTimer, setTwoFaTimer] = useState(0);
  const [maskedPhone, setMaskedPhone] = useState('registered device');
  const [generatedOtpHint, setGeneratedOtpHint] = useState<string | null>(null);

  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    let timer: ReturnType<typeof setInterval>;
    if (twoFaTimer > 0) {
      timer = setInterval(() => setTwoFaTimer((t) => t - 1), 1000);
    }
    return () => clearInterval(timer);
  }, [twoFaTimer]);

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setErrorMsg(null);

    const cleanEmail = email.trim().toLowerCase();
    const cleanPassword = password.trim();

    try {
      if (require2FA && !twoFaStep) {
        const res2fa = await fetch('/api/admin/auth/send-2fa', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email: cleanEmail, password: cleanPassword }),
        });
        const data2fa = await res2fa.json();
        if (!res2fa.ok || !data2fa.success) {
          throw new Error(data2fa.message || data2fa.error || 'Failed to verify credentials for 2FA.');
        }
        setMaskedPhone(data2fa.maskedPhone || 'registered device');
        setGeneratedOtpHint(data2fa.demoOtp || null);
        setTwoFaStep(true);
        setTwoFaTimer(60);
        setIsLoading(false);
        return;
      }

      const res = await fetch('/api/admin/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          identifier: cleanEmail,
          email: cleanEmail,
          password: cleanPassword,
          authMethod: 'OFFICIAL_PASSWORD',
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.message || data.error || 'Access denied. Invalid administrator credentials.');
      }

      onLoginSuccess(data.token, data.admin);
    } catch (err: any) {
      setErrorMsg(err.message || 'Login failed. Only the authorized administrator email is permitted.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleVerify2Fa = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setErrorMsg(null);

    try {
      const res = await fetch('/api/admin/auth/verify-2fa', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim().toLowerCase(), code: twoFaCode.trim() }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.message || data.error || 'Invalid 2FA security code.');
      }

      onLoginSuccess(data.token, data.admin);
    } catch (err: any) {
      setErrorMsg(err.message || '2FA verification failed.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="bg-[#f7f9fb] min-h-screen w-full max-w-full flex text-[#191c1e] font-sans overflow-x-clip selection:bg-[#031635] selection:text-white">
      {/* Top Exit button for quick switching back to citizen portal */}
      <button
        onClick={onBackToCitizen}
        className="fixed top-4 right-4 z-50 flex items-center gap-2 text-xs font-semibold text-[#031635] bg-white/90 hover:bg-white border border-[#c5c6cf] px-3.5 py-2 rounded-full shadow-sm hover:shadow transition-all cursor-pointer backdrop-blur-sm"
      >
        <ArrowLeft className="w-3.5 h-3.5" />
        <span>Exit to Citizen Portal</span>
      </button>

      {/* Left Side: Branding (Hidden on mobile) */}
      <div className="hidden lg:flex w-1/2 bg-[#031635] relative flex-col justify-between p-12 xl:p-16 overflow-hidden min-h-screen">
        <div className="absolute -top-32 -left-32 w-[600px] h-[600px] bg-[#1a2b4b] rounded-full opacity-40 blur-3xl pointer-events-none"></div>
        <div className="absolute bottom-10 -right-10 w-[500px] h-[500px] bg-[#003408]/20 rounded-full opacity-30 blur-3xl pointer-events-none"></div>

        <div className="z-10 mt-6">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#1a2b4b] text-[#b6c6ef] text-xs font-mono mb-4 border border-white/10">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
            AUTHORIZED OWNER ACCESS ONLY
          </div>

          <div className="mb-3">
            <JanAiLogo
              variant="horizontal"
              theme="dark"
              iconSize={52}
              showAbout={true}
              badgeText="GOV ADMIN"
              subtitle="AI-Powered Welfare Scheme Management"
              subtext="National Administration & Deterministic Eligibility Platform"
            />
          </div>

          <p className="text-sm text-slate-300/80 mt-2 max-w-md leading-relaxed">
            Centralized administration portal for AI-assisted OCR circular digitization, eligibility rules, and audit governance.
          </p>
        </div>

        <div className="z-10 grid grid-cols-2 gap-3 max-w-md">
          <div className="p-3.5 rounded-xl bg-white/5 border border-white/10 backdrop-blur-xs">
            <div className="text-xs font-bold text-white flex items-center gap-1.5">
              <Globe className="w-3.5 h-3.5 text-amber-400" />
              <span>Single-Owner Lock</span>
            </div>
            <div className="text-[11px] text-slate-300 mt-1">Allowlisted Administrator Email Enforcement</div>
          </div>
          <div className="p-3.5 rounded-xl bg-white/5 border border-white/10 backdrop-blur-xs">
            <div className="text-xs font-bold text-white flex items-center gap-1.5">
              <Shield className="w-3.5 h-3.5 text-emerald-400" />
              <span>Signed Session</span>
            </div>
            <div className="text-[11px] text-slate-300 mt-1">HMAC-SHA256 Token & Audit Trail</div>
          </div>
        </div>

        <div className="z-10 mb-2">
          <div className="flex items-center gap-3">
            <span className="w-12 h-12 bg-white rounded-full flex items-center justify-center shadow-lg border border-white/20 text-[#031635]">
              <Shield className="w-6 h-6 text-[#031635]" />
            </span>
            <div>
              <p className="text-sm font-bold text-white">National Informatics Centre</p>
              <p className="text-xs text-white/70">Government of India</p>
            </div>
          </div>
        </div>
      </div>

      {/* Right Side: Login Form */}
      <div className="w-full lg:w-1/2 flex flex-col justify-center items-center p-4 sm:p-8 lg:p-12 bg-[#f7f9fb] relative min-h-screen">
        <div className="w-full max-w-md my-auto py-6">
          <div className="lg:hidden mb-6 flex justify-center">
            <JanAiLogo
              variant="horizontal"
              iconSize={36}
              badgeText="GOV ADMIN"
              subtitle="AI-Powered Welfare Scheme Management"
              subtext="National Administration Portal"
              showAbout={true}
            />
          </div>

          <div className="bg-white rounded-2xl shadow-[0px_4px_24px_rgba(26,43,75,0.06)] border border-[#CBD5E1] p-6 sm:p-8 relative overflow-hidden">
            <div className="absolute top-0 left-0 w-full h-1.5 bg-[#031635]"></div>

            <div className="mb-5">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-xl sm:text-2xl font-bold text-[#191c1e]">Admin Portal Sign In</h2>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-50 text-amber-900 border border-amber-200 shrink-0">
                  Restricted
                </span>
              </div>
              <p className="text-xs sm:text-sm text-[#44474e] mt-1">
                Sign in with the authorized administrator email and password.
              </p>
            </div>

            {errorMsg && (
              <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-xl text-xs text-red-800 flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-red-600 shrink-0" />
                <span>{errorMsg}</span>
              </div>
            )}

            {!twoFaStep ? (
              <form onSubmit={handleLoginSubmit} className="space-y-4">
                <div className="space-y-1 relative group">
                  <label className="block text-xs font-semibold text-[#191c1e]" htmlFor="admin-email">
                    Authorized Admin Email
                  </label>
                  <div className="relative">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-[#75777f] group-focus-within:text-[#031635] transition-colors">
                      <Mail className="w-4 h-4" />
                    </span>
                    <input
                      className="w-full pl-9 pr-3 py-2.5 bg-white border border-[#CBD5E1] rounded-lg focus:ring-2 focus:ring-[#031635] focus:border-[#031635] transition-all text-xs sm:text-sm text-[#191c1e] placeholder:text-[#75777f] outline-none"
                      id="admin-email"
                      name="email"
                      placeholder="Enter authorized email"
                      required
                      autoComplete="email"
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                    />
                  </div>
                </div>

                <div className="space-y-1 relative group">
                  <label className="block text-xs font-semibold text-[#191c1e]" htmlFor="admin-password">
                    Password
                  </label>
                  <div className="relative">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-[#75777f] group-focus-within:text-[#031635] transition-colors">
                      <Lock className="w-4 h-4" />
                    </span>
                    <input
                      className="w-full pl-9 pr-10 py-2.5 bg-white border border-[#CBD5E1] rounded-lg focus:ring-2 focus:ring-[#031635] focus:border-[#031635] transition-all text-xs sm:text-sm text-[#191c1e] placeholder:text-[#75777f] outline-none"
                      id="admin-password"
                      name="password"
                      placeholder="••••••••"
                      required
                      autoComplete="current-password"
                      type={showPassword ? 'text' : 'password'}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <div className="flex items-center justify-between text-xs pt-1">
                  <div className="flex items-center">
                    <input
                      className="h-4 w-4 rounded border-[#c5c6cf] text-[#031635] focus:ring-[#031635] cursor-pointer"
                      id="remember-me"
                      name="remember-me"
                      type="checkbox"
                      checked={rememberMe}
                      onChange={(e) => setRememberMe(e.target.checked)}
                    />
                    <label className="ml-2 block text-xs text-[#191c1e] cursor-pointer" htmlFor="remember-me">
                      Remember this device
                    </label>
                  </div>

                  <label className="flex items-center gap-1.5 text-xs text-slate-600 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={require2FA}
                      onChange={(e) => setRequire2FA(e.target.checked)}
                      className="rounded border-[#c5c6cf] text-[#031635] focus:ring-[#031635]"
                    />
                    <span>2FA OTP</span>
                  </label>
                </div>

                <button
                  disabled={isLoading}
                  className="w-full flex justify-center items-center gap-2 py-2.5 sm:py-3 px-4 border border-transparent rounded-lg shadow-sm text-xs sm:text-sm font-semibold text-white bg-[#031635] hover:bg-[#1a2b4b] focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-[#031635] transition-colors relative overflow-hidden group cursor-pointer disabled:opacity-75"
                  type="submit"
                >
                  <span className="relative z-10 flex items-center gap-2">
                    {isLoading ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Shield className="w-4 h-4" />}
                    <span>{isLoading ? 'Verifying Credentials...' : require2FA ? 'Verify & Send 2FA' : 'Sign In'}</span>
                  </span>
                </button>
              </form>
            ) : (
              <form onSubmit={handleVerify2Fa} className="space-y-4">
                <div className="p-3 bg-[#e6e8ea] border border-[#c5c6cf] rounded-xl text-xs text-[#191c1e] flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <Smartphone className="w-4 h-4 text-[#031635] shrink-0" />
                    <span className="truncate">2FA code generated for {maskedPhone}</span>
                  </div>
                  {generatedOtpHint && (
                    <span className="font-mono font-bold bg-[#031635] text-white px-2 py-0.5 rounded text-[10px] shrink-0">
                      OTP: {generatedOtpHint}
                    </span>
                  )}
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="text-xs font-semibold text-[#191c1e]">Enter 6-Digit 2FA Security Code</label>
                    {twoFaTimer > 0 ? (
                      <span className="text-[11px] text-slate-500">Resend in {twoFaTimer}s</span>
                    ) : (
                      <button
                        type="button"
                        onClick={handleLoginSubmit}
                        className="text-[11px] font-semibold text-[#031635] hover:underline cursor-pointer"
                      >
                        Resend Code
                      </button>
                    )}
                  </div>
                  <input
                    type="text"
                    value={twoFaCode}
                    onChange={(e) => setTwoFaCode(e.target.value)}
                    placeholder="Enter 6-digit code"
                    maxLength={6}
                    required
                    className="w-full py-2.5 text-center text-lg font-mono font-bold tracking-widest bg-white border border-[#CBD5E1] rounded-lg focus:border-[#031635] focus:ring-1 focus:ring-[#031635] outline-none text-[#191c1e]"
                  />
                </div>

                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setTwoFaStep(false);
                      setTwoFaCode('');
                      setGeneratedOtpHint(null);
                    }}
                    className="w-1/3 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg font-semibold text-xs transition-colors cursor-pointer"
                  >
                    Back
                  </button>
                  <button
                    type="submit"
                    disabled={isLoading}
                    className="flex-1 py-2.5 bg-[#031635] hover:bg-[#1a2b4b] text-white rounded-lg font-semibold text-xs shadow-md transition-all flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-75"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    <span>{isLoading ? 'Verifying 2FA...' : 'Verify & Access'}</span>
                  </button>
                </div>
              </form>
            )}

            <div className="mt-5 pt-4 border-t border-[#CBD5E1] flex items-center justify-center gap-1.5 text-[11px] text-slate-600 font-medium">
              <Shield className="w-3.5 h-3.5 text-[#031635]" />
              <span>Authorized Administrator Access Only</span>
            </div>
          </div>

          <p className="mt-4 text-center text-xs text-[#44474e] opacity-80">
            Authorized Government Access Only. © 2026 National Informatics Centre.
          </p>
        </div>
      </div>
    </div>
  );
};
