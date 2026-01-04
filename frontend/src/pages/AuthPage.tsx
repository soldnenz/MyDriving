import React, { useState } from 'react'
import { LoginForm } from '../components/auth/LoginForm'
import { RegistrationForm } from '../components/auth/RegistrationForm'
import { useLanguage } from '../contexts/LanguageContext'

export const AuthPage: React.FC = () => {
  const { t } = useLanguage()
  const [isLogin, setIsLogin] = useState(true)

  return (
    <div className="min-h-screen py-10 px-4 sm:px-6 flex items-center justify-center bg-gradient-to-br from-white via-primary-50 to-primary-100">
      <div className="max-w-md w-full">
        <div className="text-center mb-8">
          <h2 className="text-3xl font-bold text-primary-900">
            {isLogin ? t('auth.login.title') : t('auth.register.title')}
          </h2>
          <p className="mt-2 text-primary-600">
            {isLogin ? t('auth.login.subtitle') : t('auth.register.subtitle')}
          </p>
        </div>

        <div className="bg-white rounded-xl shadow-card-lg p-6 sm:p-8 border border-primary-200">
          <div className="flex mb-6">
            <button 
              className={`flex-1 py-2 text-center transition-all ${isLogin ? 'font-semibold text-primary-900 border-b-2 border-primary-600' : 'text-primary-400'}`}
              onClick={() => setIsLogin(true)}
            >
              {t('auth.login.tab')}
            </button>
            <button 
              className={`flex-1 py-2 text-center transition-all ${!isLogin ? 'font-semibold text-primary-900 border-b-2 border-primary-600' : 'text-primary-400'}`}
              onClick={() => setIsLogin(false)}
            >
              {t('auth.register.tab')}
            </button>
          </div>

          {isLogin ? <LoginForm /> : <RegistrationForm />}
        </div>
      </div>
    </div>
  )
}
