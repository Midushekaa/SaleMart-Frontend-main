import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { MailIcon, LockIcon, ArrowLeftIcon, Loader2Icon, KeyRoundIcon, CheckCircle2Icon } from 'lucide-react';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000';

interface ForgotPasswordPageProps {
  onBackToLogin: () => void;
}
type Step = 'email' | 'otp' | 'new-password' | 'success';
export function ForgotPasswordPage({
  onBackToLogin
}: ForgotPasswordPageProps) {
  const [step, setStep] = useState<Step>('email');
  const [isLoading, setIsLoading] = useState(false);
  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState(['', '', '', '', '', '']);
  const [passwords, setPasswords] = useState({
    new: '',
    confirm: ''
  });

  const [errorMessage, setErrorMessage] = useState('');
  const [infoMessage, setInfoMessage] = useState('');

  const normalizeError = (payload: any, fallback: string) => {
    const detail = payload?.detail;
    if (typeof detail === 'string' && detail.trim()) return detail;
    if (Array.isArray(detail) && detail.length > 0) {
      const first = detail[0];
      if (typeof first?.msg === 'string') return first.msg;
    }
    return fallback;
  };

  const sendResetCode = async () => {
    const res = await fetch(`${API_BASE_URL}/api/auth/forgot-password`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ email })
    });
    const payload = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(normalizeError(payload, 'Unable to send reset code'));
    }
    return payload;
  };

  const handleEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');
    setInfoMessage('');
    setIsLoading(true);
    try {
      await sendResetCode();
      setInfoMessage(`Reset code sent to ${email}`);
      setStep('otp');
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Unable to send reset code');
    } finally {
      setIsLoading(false);
    }
  };

  const handleOtpSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');
    setInfoMessage('');
    setIsLoading(true);
    const code = otp.join('');
    try {
      const res = await fetch(`${API_BASE_URL}/api/auth/verify-reset-code`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ email, code })
      });
      const payload = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(normalizeError(payload, 'Invalid or expired reset code'));
      }
      setInfoMessage('Code verified');
      setStep('new-password');
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Invalid or expired reset code');
    } finally {
      setIsLoading(false);
    }
  };

  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');
    setInfoMessage('');
    if (passwords.new !== passwords.confirm) {
      setErrorMessage("Passwords don't match");
      return;
    }
    setIsLoading(true);
    try {
      const res = await fetch(`${API_BASE_URL}/api/auth/reset-password`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          email,
          code: otp.join(''),
          newPassword: passwords.new
        })
      });
      const payload = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(normalizeError(payload, 'Unable to reset password'));
      }
      setStep('success');
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Unable to reset password');
    } finally {
      setIsLoading(false);
    }
  };
  const handleOtpChange = (index: number, value: string) => {
    if (value.length > 1) value = value[0];
    const newOtp = [...otp];
    newOtp[index] = value;
    setOtp(newOtp);
    // Auto-focus next input
    if (value && index < 5) {
      const nextInput = document.getElementById(`otp-${index + 1}`);
      nextInput?.focus();
    }
  };
  const handleOtpKeyDown = (index: number, e: React.KeyboardEvent) => {
    if (e.key === 'Backspace' && !otp[index] && index > 0) {
      const prevInput = document.getElementById(`otp-${index - 1}`);
      prevInput?.focus();
    }
  };
  return <div className="min-h-screen w-full bg-[#1a0b2e] flex flex-col justify-center py-12 sm:px-6 lg:px-8 relative overflow-hidden">
      {/* Background decorative elements */}
      <div className="absolute top-0 left-0 w-full h-full overflow-hidden z-0 pointer-events-none">
        <div className="absolute -top-[20%] -left-[10%] w-[50%] h-[50%] rounded-full bg-purple-600/20 blur-[100px]" />
        <div className="absolute top-[60%] -right-[10%] w-[40%] h-[60%] rounded-full bg-fuchsia-600/20 blur-[100px]" />
      </div>

      <div className="sm:mx-auto sm:w-full sm:max-w-md relative z-10">
        <motion.div initial={{
        opacity: 0,
        y: -20
      }} animate={{
        opacity: 1,
        y: 0
      }} transition={{
        duration: 0.5
      }} className="flex flex-col items-center justify-center">
          <img src="/pasted-image.png" alt="SaleMart Logo" className="h-24 w-auto object-contain mb-2" />
        </motion.div>
        <motion.h2 initial={{
        opacity: 0,
        y: -10
      }} animate={{
        opacity: 1,
        y: 0
      }} transition={{
        duration: 0.5,
        delay: 0.1
      }} className="mt-2 text-center text-3xl font-extrabold text-white tracking-tight">
          Reset Password
        </motion.h2>
      </div>

      <motion.div initial={{
      opacity: 0,
      y: 20
    }} animate={{
      opacity: 1,
      y: 0
    }} transition={{
      duration: 0.5,
      delay: 0.3
    }} className="mt-8 sm:mx-auto sm:w-full sm:max-w-md relative z-10">
        <div className="bg-white/10 backdrop-blur-xl py-8 px-4 shadow-2xl sm:rounded-2xl sm:px-10 border border-white/10 min-h-[400px] flex flex-col">
          {step !== 'success' && <button onClick={step === 'email' ? onBackToLogin : () => setStep(step === 'otp' ? 'email' : 'otp')} className="flex items-center text-sm text-purple-300 hover:text-white mb-6 transition-colors w-fit">
              <ArrowLeftIcon className="h-4 w-4 mr-1" />
              Back
            </button>}

          {errorMessage ? <p className="mb-4 rounded-lg bg-red-500/20 px-3 py-2 text-xs text-red-200">{errorMessage}</p> : null}
          {infoMessage ? <p className="mb-4 rounded-lg bg-emerald-500/20 px-3 py-2 text-xs text-emerald-200">{infoMessage}</p> : null}

          <div className="flex-1 flex flex-col justify-center">
            <AnimatePresence mode="wait">
              {/* STEP 1: EMAIL */}
              {step === 'email' && <motion.div key="step-email" initial={{
              opacity: 0,
              x: 20
            }} animate={{
              opacity: 1,
              x: 0
            }} exit={{
              opacity: 0,
              x: -20
            }} transition={{
              duration: 0.3
            }}>
                  <div className="text-center mb-6">
                    <div className="mx-auto h-12 w-12 rounded-full bg-purple-500/20 flex items-center justify-center mb-4">
                      <MailIcon className="h-6 w-6 text-purple-300" />
                    </div>
                    <p className="text-sm text-purple-200">
                      Enter your email address and we'll send you a code to
                      reset your password.
                    </p>
                  </div>

                  <form className="space-y-5" onSubmit={handleEmailSubmit}>
                    <div>
                      <label className="block text-sm font-medium text-purple-100">
                        Email Address
                      </label>
                      <div className="mt-1 relative rounded-md shadow-sm">
                        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                          <MailIcon className="h-5 w-5 text-purple-300" />
                        </div>
                        <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className="block w-full pl-10 pr-3 py-3 border border-white/20 rounded-lg bg-white/5 text-white placeholder-purple-300/50 focus:ring-purple-500 focus:border-purple-500 sm:text-sm transition-colors" placeholder="you@example.com" />
                      </div>
                    </div>

                    <button type="submit" disabled={isLoading || !email} className="w-full flex justify-center py-3 px-4 border border-transparent rounded-lg shadow-lg text-sm font-bold text-white bg-gradient-to-r from-fuchsia-600 to-purple-600 hover:from-fuchsia-500 hover:to-purple-500 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-purple-500 focus:ring-offset-[#1a0b2e] transition-all disabled:opacity-70 disabled:cursor-not-allowed">
                      {isLoading ? <Loader2Icon className="h-5 w-5 animate-spin" /> : 'Send Reset Code'}
                    </button>
                  </form>
                </motion.div>}

              {/* STEP 2: OTP */}
              {step === 'otp' && <motion.div key="step-otp" initial={{
              opacity: 0,
              x: 20
            }} animate={{
              opacity: 1,
              x: 0
            }} exit={{
              opacity: 0,
              x: -20
            }} transition={{
              duration: 0.3
            }}>
                  <div className="text-center mb-6">
                    <div className="mx-auto h-12 w-12 rounded-full bg-purple-500/20 flex items-center justify-center mb-4">
                      <KeyRoundIcon className="h-6 w-6 text-purple-300" />
                    </div>
                    <p className="text-sm text-purple-200">
                      We've sent a 6-digit code to{' '}
                      <span className="font-semibold text-white">{email}</span>
                    </p>
                  </div>

                  <form className="space-y-6" onSubmit={handleOtpSubmit}>
                    <div className="flex justify-between gap-2">
                      {otp.map((digit, index) => <input key={index} id={`otp-${index}`} type="text" inputMode="numeric" maxLength={1} value={digit} onChange={(e) => handleOtpChange(index, e.target.value)} onKeyDown={(e) => handleOtpKeyDown(index, e)} className="w-12 h-14 text-center text-xl font-bold border border-white/20 rounded-lg bg-white/5 text-white focus:ring-purple-500 focus:border-purple-500 transition-colors" />)}
                    </div>

                    <button type="submit" disabled={isLoading || otp.some((d) => !d)} className="w-full flex justify-center py-3 px-4 border border-transparent rounded-lg shadow-lg text-sm font-bold text-white bg-gradient-to-r from-fuchsia-600 to-purple-600 hover:from-fuchsia-500 hover:to-purple-500 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-purple-500 focus:ring-offset-[#1a0b2e] transition-all disabled:opacity-70 disabled:cursor-not-allowed">
                      {isLoading ? <Loader2Icon className="h-5 w-5 animate-spin" /> : 'Verify Code'}
                    </button>

                    <p className="text-center text-xs text-purple-300">
                      Didn't receive the code?{' '}
                      <button
                        type="button"
                        onClick={async () => {
                          setErrorMessage('');
                          setInfoMessage('');
                          setIsLoading(true);
                          try {
                            await sendResetCode();
                            setInfoMessage(`Reset code re-sent to ${email}`);
                          } catch (err) {
                            setErrorMessage(err instanceof Error ? err.message : 'Unable to resend reset code');
                          } finally {
                            setIsLoading(false);
                          }
                        }}
                        className="text-fuchsia-400 hover:text-fuchsia-300 font-medium">
                        Resend
                      </button>
                    </p>
                  </form>
                </motion.div>}

              {/* STEP 3: NEW PASSWORD */}
              {step === 'new-password' && <motion.div key="step-new-password" initial={{
              opacity: 0,
              x: 20
            }} animate={{
              opacity: 1,
              x: 0
            }} exit={{
              opacity: 0,
              x: -20
            }} transition={{
              duration: 0.3
            }}>
                  <div className="text-center mb-6">
                    <div className="mx-auto h-12 w-12 rounded-full bg-purple-500/20 flex items-center justify-center mb-4">
                      <LockIcon className="h-6 w-6 text-purple-300" />
                    </div>
                    <p className="text-sm text-purple-200">
                      Create a new strong password for your account.
                    </p>
                  </div>

                  <form className="space-y-5" onSubmit={handlePasswordSubmit}>
                    <div>
                      <label className="block text-sm font-medium text-purple-100">
                        New Password
                      </label>
                      <div className="mt-1 relative rounded-md shadow-sm">
                        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                          <LockIcon className="h-5 w-5 text-purple-300" />
                        </div>
                        <input type="password" required value={passwords.new} onChange={(e) => setPasswords({
                      ...passwords,
                      new: e.target.value
                    })} className="block w-full pl-10 pr-3 py-3 border border-white/20 rounded-lg bg-white/5 text-white placeholder-purple-300/50 focus:ring-purple-500 focus:border-purple-500 sm:text-sm transition-colors" placeholder="••••••••" />
                      </div>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-purple-100">
                        Confirm Password
                      </label>
                      <div className="mt-1 relative rounded-md shadow-sm">
                        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                          <LockIcon className="h-5 w-5 text-purple-300" />
                        </div>
                        <input type="password" required value={passwords.confirm} onChange={(e) => setPasswords({
                      ...passwords,
                      confirm: e.target.value
                    })} className="block w-full pl-10 pr-3 py-3 border border-white/20 rounded-lg bg-white/5 text-white placeholder-purple-300/50 focus:ring-purple-500 focus:border-purple-500 sm:text-sm transition-colors" placeholder="••••••••" />
                      </div>
                    </div>

                    <button type="submit" disabled={isLoading || !passwords.new || !passwords.confirm} className="w-full flex justify-center py-3 px-4 border border-transparent rounded-lg shadow-lg text-sm font-bold text-white bg-gradient-to-r from-fuchsia-600 to-purple-600 hover:from-fuchsia-500 hover:to-purple-500 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-purple-500 focus:ring-offset-[#1a0b2e] transition-all disabled:opacity-70 disabled:cursor-not-allowed">
                      {isLoading ? <Loader2Icon className="h-5 w-5 animate-spin" /> : 'Reset Password'}
                    </button>
                  </form>
                </motion.div>}

              {/* STEP 4: SUCCESS */}
              {step === 'success' && <motion.div key="step-success" initial={{
              opacity: 0,
              scale: 0.9
            }} animate={{
              opacity: 1,
              scale: 1
            }} transition={{
              duration: 0.4,
              type: 'spring'
            }} className="text-center py-8">
                  <div className="mx-auto h-20 w-20 rounded-full bg-emerald-500/20 flex items-center justify-center mb-6">
                    <CheckCircle2Icon className="h-10 w-10 text-emerald-400" />
                  </div>
                  <h3 className="text-2xl font-bold text-white mb-2">
                    Password Reset!
                  </h3>
                  <p className="text-purple-200 mb-8">
                    Your password has been successfully reset. You can now log
                    in with your new password.
                  </p>
                  <button onClick={onBackToLogin} className="w-full flex justify-center py-3 px-4 border border-transparent rounded-lg shadow-lg text-sm font-bold text-white bg-gradient-to-r from-fuchsia-600 to-purple-600 hover:from-fuchsia-500 hover:to-purple-500 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-purple-500 focus:ring-offset-[#1a0b2e] transition-all">
                    Return to Login
                  </button>
                </motion.div>}
            </AnimatePresence>
          </div>
        </div>
      </motion.div>
    </div>;
}