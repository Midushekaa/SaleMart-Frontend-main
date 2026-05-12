import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { XIcon, CheckCircleIcon, CreditCardIcon, BuildingIcon, PackageIcon, ArrowLeftIcon, ShieldCheckIcon, LockIcon } from 'lucide-react';
import { type CartItem } from '../../hooks/useAppState';
import { type Product } from '../../types/domain';
type PaymentMethod = 'online-transfer' | 'card-payment';
interface CheckoutModalProps {
  cart: CartItem[];
  cartTotal: number;
  products: Product[];
  onConfirm: (payload: {
    items: { productCode: string; quantity: number }[];
    paymentMethod: 'bank-transfer' | 'credit-card';
    paymentReference?: string;
  }) => Promise<{ ok: boolean; error?: string; orderNumber?: string }>;
  onClose: () => void;
}
export function CheckoutModal({
  cart,
  cartTotal,
  products,
  onConfirm,
  onClose
}: CheckoutModalProps) {
  const [selectedMethod, setSelectedMethod] = useState<PaymentMethod | null>(null);
  const [step, setStep] = useState<'summary' | 'payment' | 'success'>('summary');
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [formData, setFormData] = useState({
    reference: '',
    cardNumber: '',
    expiry: '',
    cvv: '',
    bankName: '',
    accountNumber: ''
  });
  const tax = cartTotal * 0.12;
  const grandTotal = cartTotal + tax;
  const getProductImage = (productId: string) => {
    const product = products.find((p) => p.id === productId);
    return product?.image || '';
  };
  const handleConfirmPayment = async () => {
    if (!selectedMethod) {
      return;
    }
    setSubmitting(true);
    setSubmitError(null);
    const paymentMethod = selectedMethod === 'online-transfer' ? 'bank-transfer' : 'credit-card';
    const paymentReference = selectedMethod === 'online-transfer'
      ? formData.reference || formData.accountNumber || `BANK-${Date.now()}`
      : formData.cardNumber.replace(/\s+/g, '').slice(-4) || `CARD-${Date.now()}`;
    const result = await onConfirm({
      items: cart.map((item) => ({ productCode: item.productId, quantity: item.quantity })),
      paymentMethod,
      paymentReference
    });
    setSubmitting(false);
    if (!result.ok) {
      setSubmitError(result.error || 'Unable to place order');
      return;
    }
    setStep('success');
    setTimeout(() => {
      onClose();
    }, 2000);
  };
  const formatCardNumber = (value: string) => {
    const cleaned = value.replace(/\D/g, '').slice(0, 16);
    return cleaned.replace(/(.{4})/g, '$1 ').trim();
  };
  const formatExpiry = (value: string) => {
    const cleaned = value.replace(/\D/g, '').slice(0, 4);
    if (cleaned.length >= 3) {
      return cleaned.slice(0, 2) + '/' + cleaned.slice(2);
    }
    return cleaned;
  };
  return <AnimatePresence>
      <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
        <motion.div initial={{
        opacity: 0
      }} animate={{
        opacity: 1
      }} exit={{
        opacity: 0
      }} className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={onClose} />
        <motion.div initial={{
        opacity: 0,
        scale: 0.95,
        y: 20
      }} animate={{
        opacity: 1,
        scale: 1,
        y: 0
      }} exit={{
        opacity: 0,
        scale: 0.95,
        y: 20
      }} transition={{
        duration: 0.3,
        ease: [0.16, 1, 0.3, 1]
      }} className="relative bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-hidden flex flex-col">
          {/* Success State */}
          {step === 'success' && <div className="flex flex-col items-center justify-center py-20 px-8">
              <motion.div initial={{
            scale: 0
          }} animate={{
            scale: 1
          }} transition={{
            type: 'spring',
            stiffness: 200,
            damping: 15,
            delay: 0.1
          }} className="h-20 w-20 rounded-full bg-emerald-100 flex items-center justify-center mb-6">
                <motion.div initial={{
              scale: 0
            }} animate={{
              scale: 1
            }} transition={{
              type: 'spring',
              stiffness: 200,
              damping: 15,
              delay: 0.3
            }}>
                  <CheckCircleIcon className="h-10 w-10 text-emerald-600" />
                </motion.div>
              </motion.div>
              <motion.h3 initial={{
            opacity: 0,
            y: 10
          }} animate={{
            opacity: 1,
            y: 0
          }} transition={{
            delay: 0.4
          }} className="text-xl font-bold text-slate-900 mb-2">
                Payment Successful!
              </motion.h3>
              <motion.p initial={{
            opacity: 0,
            y: 10
          }} animate={{
            opacity: 1,
            y: 0
          }} transition={{
            delay: 0.5
          }} className="text-sm text-slate-500 text-center">
                Your order has been placed and is being processed.
              </motion.p>
              <motion.div initial={{
            opacity: 0
          }} animate={{
            opacity: 1
          }} transition={{
            delay: 0.7
          }} className="mt-4 flex items-center gap-2 text-xs text-slate-400">
                <ShieldCheckIcon className="h-3.5 w-3.5" />
                Payment verified and secured
              </motion.div>
            </div>}

          {/* Summary + Payment Steps */}
          {step !== 'success' && <>
              {/* Header */}
              <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
                <div className="flex items-center gap-3">
                  {step === 'payment' && <button onClick={() => setStep('summary')} className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors">
                      <ArrowLeftIcon className="h-4 w-4" />
                    </button>}
                  <div>
                    <h3 className="text-lg font-bold text-slate-900">
                      {step === 'summary' ? 'Order Summary' : 'Payment Method'}
                    </h3>
                    <p className="text-xs text-slate-500">
                      {step === 'summary' ? `${cart.length} item${cart.length !== 1 ? 's' : ''} in your order` : 'Choose how you want to pay'}
                    </p>
                  </div>
                </div>
                <button onClick={onClose} className="p-2 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors">
                  <XIcon className="h-5 w-5" />
                </button>
              </div>

              {/* Content */}
              <div className="flex-1 overflow-y-auto">
                {step === 'summary' && <div className="p-6">
                    {/* Items */}
                    <div className="space-y-3 mb-6">
                      {cart.map((item, i) => {
                  const imgSrc = getProductImage(item.productId);
                  return <motion.div key={item.productId} initial={{
                    opacity: 0,
                    x: -10
                  }} animate={{
                    opacity: 1,
                    x: 0
                  }} transition={{
                    delay: i * 0.05
                  }} className="flex items-center gap-3 p-3 rounded-xl bg-slate-50">
                            <div className="h-12 w-12 rounded-lg bg-white border border-slate-200 flex items-center justify-center flex-shrink-0 overflow-hidden">
                              {imgSrc ? <img src={imgSrc} alt={item.productName} className="h-full w-full object-cover" /> : <PackageIcon className="h-5 w-5 text-slate-400" />}
                            </div>
                            <div className="flex-1 min-w-0">
                              <p className="text-sm font-medium text-slate-900 truncate">
                                {item.productName}
                              </p>
                              <p className="text-xs text-slate-500">
                                {item.quantity} {item.unit}s Ã— â‚±
                                {item.price.toFixed(2)}
                              </p>
                            </div>
                            <p className="text-sm font-semibold text-slate-900 flex-shrink-0">
                              â‚±
                              {(item.price * item.quantity).toLocaleString(undefined, {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2
                      })}
                            </p>
                          </motion.div>;
                })}
                    </div>

                    {/* Totals */}
                    <div className="border-t border-slate-100 pt-4 space-y-2">
                      <div className="flex items-center justify-between text-sm">
                        <span className="text-slate-500">Subtotal</span>
                        <span className="text-slate-700">
                          â‚±
                          {cartTotal.toLocaleString(undefined, {
                      minimumFractionDigits: 2,
                      maximumFractionDigits: 2
                    })}
                        </span>
                      </div>
                      <div className="flex items-center justify-between text-sm">
                        <span className="text-slate-500">VAT (12%)</span>
                        <span className="text-slate-700">
                          â‚±
                          {tax.toLocaleString(undefined, {
                      minimumFractionDigits: 2,
                      maximumFractionDigits: 2
                    })}
                        </span>
                      </div>
                      <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                        <span className="text-base font-semibold text-slate-900">
                          Total
                        </span>
                        <span className="text-xl font-bold text-fuchsia-700">
                          â‚±
                          {grandTotal.toLocaleString(undefined, {
                      minimumFractionDigits: 2,
                      maximumFractionDigits: 2
                    })}
                        </span>
                      </div>
                    </div>
                  </div>}

                {step === 'payment' && <div className="p-6">
                    {/* Payment Method Cards */}
                    <div className="grid grid-cols-2 gap-3 mb-6">
                      <button onClick={() => setSelectedMethod('online-transfer')} className={`flex flex-col items-center gap-2 p-4 rounded-xl border-2 transition-all ${selectedMethod === 'online-transfer' ? 'border-sky-500 bg-sky-50 shadow-sm' : 'border-slate-200 hover:border-slate-300'}`}>
                        <div className={`h-10 w-10 rounded-lg flex items-center justify-center ${selectedMethod === 'online-transfer' ? 'bg-sky-500' : 'bg-sky-100'}`}>
                          <BuildingIcon className={`h-5 w-5 ${selectedMethod === 'online-transfer' ? 'text-white' : 'text-sky-600'}`} />
                        </div>
                        <span className={`text-sm font-semibold ${selectedMethod === 'online-transfer' ? 'text-sky-700' : 'text-slate-700'}`}>
                          Online Transfer
                        </span>
                        <span className="text-[10px] text-slate-400">
                          Direct Bank Deposit
                        </span>
                      </button>

                      <button onClick={() => setSelectedMethod('card-payment')} className={`flex flex-col items-center gap-2 p-4 rounded-xl border-2 transition-all ${selectedMethod === 'card-payment' ? 'border-violet-500 bg-violet-50 shadow-sm' : 'border-slate-200 hover:border-slate-300'}`}>
                        <div className={`h-10 w-10 rounded-lg flex items-center justify-center ${selectedMethod === 'card-payment' ? 'bg-violet-500' : 'bg-violet-100'}`}>
                          <CreditCardIcon className={`h-5 w-5 ${selectedMethod === 'card-payment' ? 'text-white' : 'text-violet-600'}`} />
                        </div>
                        <span className={`text-sm font-semibold ${selectedMethod === 'card-payment' ? 'text-violet-700' : 'text-slate-700'}`}>
                          Card Payment
                        </span>
                        <span className="text-[10px] text-slate-400">
                          Visa / Mastercard
                        </span>
                      </button>
                    </div>

                    {/* Payment Form Fields */}
                    <AnimatePresence mode="wait">
                      {selectedMethod && <motion.div key={selectedMethod} initial={{
                  opacity: 0,
                  y: 10
                }} animate={{
                  opacity: 1,
                  y: 0
                }} exit={{
                  opacity: 0,
                  y: -10
                }} transition={{
                  duration: 0.2
                }} className="bg-slate-50 rounded-xl p-4 space-y-3">
                          {selectedMethod === 'card-payment' && <>
                              <div>
                                <label className="block text-xs font-medium text-slate-600 mb-1.5">
                                  Card Number
                                </label>
                                <div className="relative">
                                  <CreditCardIcon className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                                  <input type="text" placeholder="0000 0000 0000 0000" value={formData.cardNumber} onChange={(e) => setFormData({
                          ...formData,
                          cardNumber: formatCardNumber(e.target.value)
                        })} maxLength={19} className="w-full pl-10 pr-4 py-2.5 text-sm border border-slate-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-fuchsia-500/20 focus:border-fuchsia-400 font-mono tracking-wider" />
                                </div>
                              </div>
                              <div className="grid grid-cols-2 gap-3">
                                <div>
                                  <label className="block text-xs font-medium text-slate-600 mb-1.5">
                                    Expiry Date
                                  </label>
                                  <input type="text" placeholder="MM/YY" value={formData.expiry} onChange={(e) => setFormData({
                          ...formData,
                          expiry: formatExpiry(e.target.value)
                        })} maxLength={5} className="w-full px-3 py-2.5 text-sm border border-slate-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-fuchsia-500/20 focus:border-fuchsia-400 font-mono" />
                                </div>
                                <div>
                                  <label className="block text-xs font-medium text-slate-600 mb-1.5">
                                    CVV
                                  </label>
                                  <div className="relative">
                                    <LockIcon className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
                                    <input type="password" placeholder="â€¢â€¢â€¢" maxLength={4} value={formData.cvv} onChange={(e) => setFormData({
                            ...formData,
                            cvv: e.target.value.replace(/\D/g, '')
                          })} className="w-full pl-9 pr-4 py-2.5 text-sm border border-slate-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-fuchsia-500/20 focus:border-fuchsia-400 font-mono" />
                                  </div>
                                </div>
                              </div>
                            </>}

                          {selectedMethod === 'online-transfer' && <>
                              <div>
                                <label className="block text-xs font-medium text-slate-600 mb-1.5">
                                  Bank Name
                                </label>
                                <select value={formData.bankName} onChange={(e) => setFormData({
                        ...formData,
                        bankName: e.target.value
                      })} className="w-full px-3 py-2.5 text-sm border border-slate-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-fuchsia-500/20 focus:border-fuchsia-400">
                                  <option value="">Select a bank</option>
                                  <option value="bdo">BDO Unibank</option>
                                  <option value="bpi">
                                    Bank of the Philippine Islands
                                  </option>
                                  <option value="metrobank">Metrobank</option>
                                  <option value="landbank">
                                    Land Bank of the Philippines
                                  </option>
                                  <option value="pnb">
                                    Philippine National Bank
                                  </option>
                                  <option value="unionbank">UnionBank</option>
                                </select>
                              </div>
                              <div>
                                <label className="block text-xs font-medium text-slate-600 mb-1.5">
                                  Account Number
                                </label>
                                <input type="text" placeholder="Enter account number" value={formData.accountNumber} onChange={(e) => setFormData({
                        ...formData,
                        accountNumber: e.target.value
                      })} className="w-full px-3 py-2.5 text-sm border border-slate-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-fuchsia-500/20 focus:border-fuchsia-400 font-mono" />
                              </div>
                              <div>
                                <label className="block text-xs font-medium text-slate-600 mb-1.5">
                                  Reference Number
                                </label>
                                <input type="text" placeholder="Enter reference number" value={formData.reference} onChange={(e) => setFormData({
                        ...formData,
                        reference: e.target.value
                      })} className="w-full px-3 py-2.5 text-sm border border-slate-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-fuchsia-500/20 focus:border-fuchsia-400" />
                              </div>
                            </>}

                          <div className="flex items-center gap-2 pt-2 text-[10px] text-slate-400">
                            <ShieldCheckIcon className="h-3.5 w-3.5" />
                            Your payment information is encrypted and secure
                          </div>
                        </motion.div>}
                    </AnimatePresence>

                    {/* Total Reminder */}
                    <div className="mt-4 p-3 rounded-lg bg-fuchsia-50 border border-fuchsia-100 flex items-center justify-between">
                      <span className="text-sm font-medium text-fuchsia-700">
                        Amount to Pay
                      </span>
                      <span className="text-lg font-bold text-fuchsia-800">
                        â‚±
                        {grandTotal.toLocaleString(undefined, {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2
                  })}
                      </span>
                    </div>
                  </div>}
              </div>

              {/* Footer */}
              <div className="border-t border-slate-100 px-6 py-4 flex gap-3">
                {step === 'summary' && <>
                    <button onClick={onClose} className="flex-1 py-2.5 border border-slate-200 text-slate-600 text-sm font-medium rounded-lg hover:bg-slate-50 transition-colors">
                      Back to Cart
                    </button>
                    <button onClick={() => setStep('payment')} className="flex-1 py-2.5 bg-gradient-to-r from-fuchsia-600 to-purple-600 text-white text-sm font-semibold rounded-lg hover:from-fuchsia-500 hover:to-purple-500 transition-colors">
                      Continue to Payment
                    </button>
                  </>}
                {step === 'payment' && <div className="w-full space-y-3">
                    {submitError && <p className="text-sm text-red-600">{submitError}</p>}
                    <button onClick={() => {
                  void handleConfirmPayment();
                }} disabled={!selectedMethod || submitting} className="w-full py-3 bg-gradient-to-r from-fuchsia-600 to-purple-600 text-white text-sm font-semibold rounded-lg hover:from-fuchsia-500 hover:to-purple-500 disabled:from-slate-300 disabled:to-slate-300 disabled:text-slate-500 disabled:cursor-not-allowed transition-colors flex items-center justify-center gap-2">
                    <LockIcon className="h-4 w-4" />
                    {submitting ? 'Processing...' : 'Confirm Payment â€” â‚±'}
                    {grandTotal.toLocaleString(undefined, {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2
              })}
                  </button>
                  </div>}
              </div>
            </>}
        </motion.div>
      </div>
    </AnimatePresence>;
}
