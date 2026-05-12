import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { type UserRole } from '../types/domain';
import { UserIcon, MailIcon, LockIcon, PhoneIcon, ShieldCheckIcon, ArrowLeftIcon, Loader2Icon } from 'lucide-react';
interface RegisterPageProps {
  onRegister: (payload: {
    firstName: string;
    lastName: string;
    email: string;
    phone: string;
    userName: string;
    password: string;
    role: UserRole;
  }) => Promise<{ ok: boolean; error?: string; message?: string }>;
  onBackToLogin: () => void;
}
export function RegisterPage({
  onRegister,
  onBackToLogin
}: RegisterPageProps) {
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    userName: '',
    password: '',
    role: 'customer' as UserRole
  });
  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setErrorMessage('');
    setSuccessMessage('');
    const result = await onRegister(formData);
    if (!result.ok) {
      setErrorMessage(result.error || 'Registration failed');
      setIsLoading(false);
      return;
    }
    setSuccessMessage(result.message || 'Registration submitted. Wait for approval.');
    setIsLoading(false);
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
          Create an Account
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
          Join SaleMart today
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
    }} className="mt-8 sm:mx-auto sm:w-full sm:max-w-xl relative z-10">
        <div className="bg-white/10 backdrop-blur-xl py-8 px-4 shadow-2xl sm:rounded-2xl sm:px-10 border border-white/10">
          <button onClick={onBackToLogin} className="flex items-center text-sm text-purple-300 hover:text-white mb-6 transition-colors">
            <ArrowLeftIcon className="h-4 w-4 mr-1" />
            Back to Login
          </button>

          <form className="space-y-5" onSubmit={handleSubmit}>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div>
                <label className="block text-sm font-medium text-purple-100">
                  First Name
                </label>
                <div className="mt-1 relative rounded-md shadow-sm">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <UserIcon className="h-5 w-5 text-purple-300" />
                  </div>
                  <input name="firstName" type="text" required value={formData.firstName} onChange={handleChange} className="block w-full pl-10 pr-3 py-2.5 border border-white/20 rounded-lg bg-white/5 text-white placeholder-purple-300/50 focus:ring-purple-500 focus:border-purple-500 sm:text-sm transition-colors" placeholder="John" />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-purple-100">
                  Last Name
                </label>
                <div className="mt-1 relative rounded-md shadow-sm">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <UserIcon className="h-5 w-5 text-purple-300" />
                  </div>
                  <input name="lastName" type="text" required value={formData.lastName} onChange={handleChange} className="block w-full pl-10 pr-3 py-2.5 border border-white/20 rounded-lg bg-white/5 text-white placeholder-purple-300/50 focus:ring-purple-500 focus:border-purple-500 sm:text-sm transition-colors" placeholder="Doe" />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div>
                <label className="block text-sm font-medium text-purple-100">
                  Email Address
                </label>
                <div className="mt-1 relative rounded-md shadow-sm">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <MailIcon className="h-5 w-5 text-purple-300" />
                  </div>
                  <input name="email" type="email" required value={formData.email} onChange={handleChange} className="block w-full pl-10 pr-3 py-2.5 border border-white/20 rounded-lg bg-white/5 text-white placeholder-purple-300/50 focus:ring-purple-500 focus:border-purple-500 sm:text-sm transition-colors" placeholder="you@example.com" />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-purple-100">
                  Phone Number
                </label>
                <div className="mt-1 relative rounded-md shadow-sm">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <PhoneIcon className="h-5 w-5 text-purple-300" />
                  </div>
                  <input name="phone" type="tel" required value={formData.phone} onChange={handleChange} className="block w-full pl-10 pr-3 py-2.5 border border-white/20 rounded-lg bg-white/5 text-white placeholder-purple-300/50 focus:ring-purple-500 focus:border-purple-500 sm:text-sm transition-colors" placeholder="+63 900 000 0000" />
                </div>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-purple-100">
                Username
              </label>
              <div className="mt-1 relative rounded-md shadow-sm">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <UserIcon className="h-5 w-5 text-purple-300" />
                </div>
                <input name="userName" type="text" required value={formData.userName} onChange={handleChange} className="block w-full pl-10 pr-3 py-2.5 border border-white/20 rounded-lg bg-white/5 text-white placeholder-purple-300/50 focus:ring-purple-500 focus:border-purple-500 sm:text-sm transition-colors" placeholder="johndoe123" />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-purple-100">
                Password
              </label>
              <div className="mt-1 relative rounded-md shadow-sm">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <LockIcon className="h-5 w-5 text-purple-300" />
                </div>
                <input name="password" type="password" required value={formData.password} onChange={handleChange} className="block w-full pl-10 pr-3 py-2.5 border border-white/20 rounded-lg bg-white/5 text-white placeholder-purple-300/50 focus:ring-purple-500 focus:border-purple-500 sm:text-sm transition-colors" placeholder="â€¢â€¢â€¢â€¢â€¢â€¢â€¢â€¢" />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-purple-100">
                Account Type
              </label>
              <div className="mt-1 relative rounded-md shadow-sm">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <ShieldCheckIcon className="h-5 w-5 text-purple-300" />
                </div>
                <input value="Retail Customer (Self-registration)" readOnly className="block w-full pl-10 pr-3 py-2.5 border border-white/20 rounded-lg bg-white/5 text-white/90 sm:text-sm" />
              </div>
            </div>

            <div className="pt-2">
              <button type="submit" disabled={isLoading} className="w-full flex justify-center py-3 px-4 border border-transparent rounded-lg shadow-lg text-sm font-bold text-white bg-gradient-to-r from-fuchsia-600 to-purple-600 hover:from-fuchsia-500 hover:to-purple-500 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-purple-500 focus:ring-offset-[#1a0b2e] transition-all disabled:opacity-70 disabled:cursor-not-allowed">
                {isLoading ? <Loader2Icon className="h-5 w-5 animate-spin" /> : 'Create Account'}
              </button>
            </div>

            {errorMessage ? <p className="text-sm text-red-300 text-center">{errorMessage}</p> : null}
            {successMessage ? <p className="text-sm text-green-300 text-center">{successMessage}</p> : null}
          </form>
        </div>
      </motion.div>
    </div>;
}
