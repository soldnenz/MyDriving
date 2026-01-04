import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { CreditCard, Lock, CheckCircle, XCircle, Loader2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';

interface PaymentData {
  booking_id?: string;
  package_id?: string;
  amount: number;
  type: 'single' | 'package';
  description: string;
}

export default function PaymentPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  
  const [paymentData, setPaymentData] = useState<PaymentData | null>(null);
  const [cardNumber, setCardNumber] = useState('');
  const [cardName, setCardName] = useState('');
  const [cardExpiry, setCardExpiry] = useState('');
  const [cardCvv, setCardCvv] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [paymentStatus, setPaymentStatus] = useState<'idle' | 'processing' | 'success' | 'error'>('idle');
  const [errorMessage, setErrorMessage] = useState('');

  // Загружаем данные платежа из query параметров или localStorage
  useEffect(() => {
    const bookingId = searchParams.get('booking_id');
    const packageId = searchParams.get('package_id');
    const amount = searchParams.get('amount');
    const type = searchParams.get('type') as 'single' | 'package' | null;

    if (amount && type) {
      setPaymentData({
        booking_id: bookingId || undefined,
        package_id: packageId || undefined,
        amount: parseFloat(amount),
        type,
        description: type === 'package' 
          ? 'Оплата пакета уроков' 
          : 'Оплата одного занятия',
      });
    } else {
      // Если нет параметров, перенаправляем обратно
      navigate('/cursant/book');
    }
  }, [searchParams, navigate]);

  const formatCardNumber = (value: string) => {
    const v = value.replace(/\s+/g, '').replace(/[^0-9]/gi, '');
    const matches = v.match(/.{1,4}/g);
    return matches ? matches.join(' ') : v;
  };

  const formatExpiry = (value: string) => {
    const v = value.replace(/\D/g, '');
    if (v.length >= 2) {
      return v.slice(0, 2) + '/' + v.slice(2, 4);
    }
    return v;
  };

  const handleCardNumberChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const formatted = formatCardNumber(e.target.value);
    if (formatted.replace(/\s/g, '').length <= 16) {
      setCardNumber(formatted);
    }
  };

  const handleExpiryChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const formatted = formatExpiry(e.target.value);
    if (formatted.replace(/\D/g, '').length <= 4) {
      setCardExpiry(formatted);
    }
  };

  const handleCvvChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const v = e.target.value.replace(/\D/g, '');
    if (v.length <= 3) {
      setCardCvv(v);
    }
  };

  const validateForm = () => {
    if (!cardNumber || cardNumber.replace(/\s/g, '').length !== 16) {
      setErrorMessage('Введите корректный номер карты');
      return false;
    }
    if (!cardName || cardName.length < 3) {
      setErrorMessage('Введите имя держателя карты');
      return false;
    }
    if (!cardExpiry || cardExpiry.length !== 5) {
      setErrorMessage('Введите срок действия карты');
      return false;
    }
    if (!cardCvv || cardCvv.length !== 3) {
      setErrorMessage('Введите CVV код');
      return false;
    }
    return true;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!validateForm() || !paymentData) {
      return;
    }

    setIsProcessing(true);
    setPaymentStatus('processing');
    setErrorMessage('');

    try {
      // Эмуляция обработки платежа
      const response = await fetch('/api/payment/process', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          booking_id: paymentData.booking_id,
          package_id: paymentData.package_id,
          amount: paymentData.amount,
          payment_method: 'card',
        }),
      });

      const data = await response.json();

      if (response.ok && data.success) {
        setPaymentStatus('success');
        
        // Перенаправляем через 2 секунды
        setTimeout(() => {
          navigate('/cursant', { 
            state: { 
              paymentSuccess: true,
              type: paymentData.type 
            } 
          });
        }, 2000);
      } else {
        setPaymentStatus('error');
        setErrorMessage(data.message || 'Ошибка при обработке платежа');
      }
    } catch (error) {
      setPaymentStatus('error');
      setErrorMessage('Ошибка соединения. Попробуйте еще раз.');
    } finally {
      setIsProcessing(false);
    }
  };

  if (!paymentData) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-primary-600" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary-50 to-primary-100 py-8 px-4">
      <div className="max-w-2xl mx-auto">
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">
            Оплата
          </h1>
          <p className="text-gray-600">
            {paymentData.description}
          </p>
        </div>

        <div className="grid md:grid-cols-2 gap-6">
          {/* Payment Form */}
          <div className="bg-white rounded-2xl shadow-lg p-6">
            <div className="flex items-center gap-2 mb-6">
              <CreditCard className="w-6 h-6 text-primary-600" />
              <h2 className="text-xl font-semibold text-gray-900">
                Данные карты
              </h2>
            </div>

            {paymentStatus === 'success' ? (
              <div className="text-center py-12">
                <CheckCircle className="w-16 h-16 text-green-500 mx-auto mb-4" />
                <h3 className="text-xl font-semibold text-gray-900 mb-2">
                  Платеж успешно обработан!
                </h3>
                <p className="text-gray-600">
                  Перенаправление...
                </p>
              </div>
            ) : paymentStatus === 'error' ? (
              <div className="text-center py-12">
                <XCircle className="w-16 h-16 text-red-500 mx-auto mb-4" />
                <h3 className="text-xl font-semibold text-gray-900 mb-2">
                  Ошибка платежа
                </h3>
                <p className="text-red-600 mb-4">{errorMessage}</p>
                <button
                  onClick={() => setPaymentStatus('idle')}
                  className="px-6 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition"
                >
                  Попробовать снова
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
                {/* Card Number */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Номер карты
                  </label>
                  <input
                    type="text"
                    value={cardNumber}
                    onChange={handleCardNumberChange}
                    placeholder="1234 5678 9012 3456"
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                    maxLength={19}
                    disabled={isProcessing}
                  />
                </div>

                {/* Card Name */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Имя держателя карты
                  </label>
                  <input
                    type="text"
                    value={cardName}
                    onChange={(e) => setCardName(e.target.value.toUpperCase())}
                    placeholder="IVAN IVANOV"
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                    disabled={isProcessing}
                  />
                </div>

                {/* Expiry and CVV */}
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Срок действия
                    </label>
                    <input
                      type="text"
                      value={cardExpiry}
                      onChange={handleExpiryChange}
                      placeholder="MM/YY"
                      className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                      maxLength={5}
                      disabled={isProcessing}
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      CVV
                    </label>
                    <input
                      type="text"
                      value={cardCvv}
                      onChange={handleCvvChange}
                      placeholder="123"
                      className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                      maxLength={3}
                      disabled={isProcessing}
                    />
                  </div>
                </div>

                {errorMessage && (
                  <div className="text-red-600 text-sm">{errorMessage}</div>
                )}

                {/* Submit Button */}
                <button
                  type="submit"
                  disabled={isProcessing}
                  className="w-full py-3 bg-primary-600 text-white rounded-lg font-semibold hover:bg-primary-700 transition disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                >
                  {isProcessing ? (
                    <>
                      <Loader2 className="w-5 h-5 animate-spin" />
                      Обработка...
                    </>
                  ) : (
                    <>
                      <Lock className="w-5 h-5" />
                      Оплатить {paymentData.amount.toLocaleString('ru-RU')} ₸
                    </>
                  )}
                </button>
              </form>
            )}
          </div>

          {/* Order Summary */}
          <div className="bg-white rounded-2xl shadow-lg p-6 h-fit">
            <h2 className="text-xl font-semibold text-gray-900 mb-4">
              Детали заказа
            </h2>
            
            <div className="space-y-4 mb-6">
              <div className="flex justify-between text-gray-600">
                <span>{paymentData.description}</span>
              </div>
              
              {paymentData.type === 'package' && paymentData.package_id && (
                <div className="text-sm text-gray-500">
                  Пакет уроков
                </div>
              )}
              
              {paymentData.type === 'single' && paymentData.booking_id && (
                <div className="text-sm text-gray-500">
                  Одно занятие
                </div>
              )}
            </div>

            <div className="border-t border-gray-200 pt-4">
              <div className="flex justify-between items-center mb-4">
                <span className="text-lg font-semibold text-gray-900">
                  Итого
                </span>
                <span className="text-2xl font-bold text-primary-600">
                  {paymentData.amount.toLocaleString('ru-RU')} ₸
                </span>
              </div>
            </div>

            <div className="mt-6 p-4 bg-gray-50 rounded-lg">
              <div className="flex items-start gap-2">
                <Lock className="w-5 h-5 text-gray-400 mt-0.5" />
                <p className="text-sm text-gray-600">
                  Ваши платежные данные защищены и обрабатываются безопасно.
                  Мы не храним данные вашей карты.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

