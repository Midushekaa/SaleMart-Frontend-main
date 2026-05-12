import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { MailIcon, LockIcon, Loader2Icon } from 'lucide-react';
interface LoginPageProps {
  onLogin: (email: string, password: string) => Promise<{ ok: boolean; error?: string }>;
  onNavigateRegister: () => void;
  onNavigateForgotPassword: () => void;
}
export function LoginPage({
  onLogin,
  onNavigateRegister,
  onNavigateForgotPassword
}: LoginPageProps) {
  const [isLoading, setIsLoading] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errorMessage, setErrorMessage] = useState('');

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setErrorMessage('');
    try {
      const result = await onLogin(email, password);
      if (!result.ok) {
        setErrorMessage(typeof result.error === 'string' ? result.error : 'Invalid credentials');
      }
    } catch {
      setErrorMessage('Unable to login. Please try again.');
    } finally {
      setIsLoading(false);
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
          <img src="/pasted-image.png" alt="SaleMart Logo" className="h-28 w-auto object-contain mb-2 drop-shadow-2xl" />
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
          Welcome Back
        </motion.h2>
        <motion.p initial={{
        opacity: 0,
        y: -10
      }} animate={{
        opacity: 1,
        y: 0
      }} transition={{
        duration: 0.5,
        delay: 0.2
      }} className="mt-2 text-center text-sm text-purple-200">
          A Fresh Approach to Shopping
        </motion.p>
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
        <div className="bg-white/10 backdrop-blur-xl py-8 px-4 shadow-2xl sm:rounded-2xl sm:px-10 border border-white/10">
          <form className="space-y-6" onSubmit={handleFormSubmit}>
            <div>
              <label htmlFor="email" className="block text-sm font-medium text-purple-100">
                Email address
              </label>
              <div className="mt-1 relative rounded-md shadow-sm">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <MailIcon className="h-5 w-5 text-purple-300" aria-hidden="true" />
                </div>
                <input id="email" name="email" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} className="block w-full pl-10 pr-3 py-3 border border-white/20 rounded-lg bg-white/5 text-white placeholder-purple-300/50 focus:ring-purple-500 focus:border-purple-500 sm:text-sm transition-colors" placeholder="you@example.com" />
              </div>
            </div>

            <div>
              <label htmlFor="password" className="block text-sm font-medium text-purple-100">
                Password
              </label>
              <div className="mt-1 relative rounded-md shadow-sm">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <LockIcon className="h-5 w-5 text-purple-300" aria-hidden="true" />
                </div>
                <input id="password" name="password" type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} className="block w-full pl-10 pr-3 py-3 border border-white/20 rounded-lg bg-white/5 text-white placeholder-purple-300/50 focus:ring-purple-500 focus:border-purple-500 sm:text-sm transition-colors" placeholder="••••••••" />
              </div>
            </div>

            <div className="flex items-center justify-between">
              <div className="flex items-center">
                <input id="remember-me" name="remember-me" type="checkbox" className="h-4 w-4 text-purple-500 focus:ring-purple-500 border-white/20 rounded bg-white/5" />
                <label htmlFor="remember-me" className="ml-2 block text-sm text-purple-200">
                  Remember me
                </label>
              </div>

              <div className="text-sm">
                <button type="button" onClick={onNavigateForgotPassword} className="font-medium text-fuchsia-400 hover:text-fuchsia-300 transition-colors">
                  Forgot password?
                </button>
              </div>
            </div>

            <div>
              <button type="submit" disabled={isLoading} className="w-full flex justify-center py-3 px-4 border border-transparent rounded-lg shadow-lg text-sm font-bold text-white bg-gradient-to-r from-fuchsia-600 to-purple-600 hover:from-fuchsia-500 hover:to-purple-500 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-purple-500 focus:ring-offset-[#1a0b2e] transition-all disabled:opacity-70 disabled:cursor-not-allowed">
                {isLoading ? <Loader2Icon className="h-5 w-5 animate-spin" /> : 'Sign in'}
              </button>
            </div>

            {errorMessage ? <p className="text-sm text-red-300 text-center">{errorMessage}</p> : null}
          </form>

          <div className="mt-8 pt-6 border-t border-white/10">
            <p className="text-center text-sm text-purple-200">
              Don't have an account?{' '}
              <button onClick={onNavigateRegister} className="font-bold text-fuchsia-400 hover:text-fuchsia-300 transition-colors">
                Register now
              </button>
            </p>
          </div>
        </div>

        <p className="text-center text-xs text-purple-400/50 mt-8">
          © {new Date().getFullYear()} SaleMart. All rights reserved.
        </p>
      </motion.div>
    </div>;
}