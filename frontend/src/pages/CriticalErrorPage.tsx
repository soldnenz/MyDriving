import React, { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Button } from 'antd';
import { ArrowLeftOutlined, ReloadOutlined } from '@ant-design/icons';
import { AlertTriangle } from 'lucide-react';

export const CriticalErrorPage: React.FC = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();

  // Логируем всю информацию об ошибке при загрузке страницы
  useEffect(() => {
    console.group('🚨 CRITICAL ERROR DETECTED');
    console.error('===========================================');
    console.error('Critical Error Page Loaded');
    console.error('===========================================');
    
    // Получаем информацию об ошибке из sessionStorage
    try {
      const errorInfoStr = sessionStorage.getItem('criticalError');
      console.log('📦 Error Info from sessionStorage:', errorInfoStr);
      
      if (errorInfoStr) {
        const errorInfo = JSON.parse(errorInfoStr);
        console.error('🔴 Error Details:');
        console.error('  Code:', errorInfo.code);
        console.error('  Message:', errorInfo.message);
        console.error('  Status Code:', errorInfo.statusCode);
        console.error('  Timestamp:', errorInfo.timestamp);
        console.error('  Original URL:', errorInfo.originalUrl);
        console.error('  Full Error Object:', errorInfo);
      } else {
        console.warn('⚠️ No error info found in sessionStorage');
      }
    } catch (e) {
      console.error('❌ Error parsing error info from sessionStorage:', e);
    }
    
    // Логируем текущее состояние
    console.log('📍 Current Location:', {
      pathname: window.location.pathname,
      search: window.location.search,
      hash: window.location.hash,
      href: window.location.href,
    });
    
    // Логируем историю навигации
    console.log('📚 Navigation History:', {
      length: window.history.length,
      state: window.history.state,
    });
    
    // Логируем информацию о браузере
    console.log('🌐 Browser Info:', {
      userAgent: navigator.userAgent,
      language: navigator.language,
      languages: navigator.languages,
    });
    
    // Проверяем localStorage и sessionStorage
    console.log('💾 Storage Info:', {
      localStorageKeys: Object.keys(localStorage),
      sessionStorageKeys: Object.keys(sessionStorage),
    });
    
    // Логируем стек вызовов, если доступен
    if (Error.captureStackTrace) {
      const stack = new Error().stack;
      console.error('📚 Stack Trace:', stack);
    }
    
    console.error('===========================================');
    console.groupEnd();
  }, []);

  // Получаем URL страницы, на которой произошла ошибка
  const getOriginalUrl = (): string | null => {
    try {
      const errorInfo = sessionStorage.getItem('criticalError');
      console.log('[CriticalErrorPage] Reading from sessionStorage:', errorInfo);
      
      if (errorInfo) {
        const parsed = JSON.parse(errorInfo);
        const originalUrl = parsed.originalUrl;
        console.log('[CriticalErrorPage] Parsed originalUrl:', originalUrl);
        console.log('[CriticalErrorPage] Current pathname:', window.location.pathname);
        
        // Проверяем, что URL валидный и не является страницей ошибки
        if (originalUrl && 
            typeof originalUrl === 'string' && 
            originalUrl.trim() !== '' &&
            !originalUrl.startsWith('/error')) {
          console.log('[CriticalErrorPage] Returning originalUrl:', originalUrl);
          return originalUrl;
        } else {
          console.log('[CriticalErrorPage] originalUrl is invalid or is error page');
        }
      } else {
        console.log('[CriticalErrorPage] No criticalError found in sessionStorage');
      }
    } catch (e) {
      console.error('[CriticalErrorPage] Error parsing criticalError from sessionStorage:', e);
    }
    return null;
  };

  const handleGoBack = () => {
    // Пытаемся вернуться назад, если есть история
    if (window.history.length > 1) {
      navigate(-1);
    } else {
      // Если истории нет, идем на главную
      navigate('/');
    }
  };

  const handleRefresh = () => {
    // Получаем оригинальный URL ДО очистки
    const originalUrl = getOriginalUrl();
    console.log('handleRefresh - originalUrl:', originalUrl);
    
    // Очищаем информацию об ошибке
    sessionStorage.removeItem('criticalError');
    
    // Перезагружаем оригинальную страницу или главную
    if (originalUrl) {
      console.log('Redirecting to originalUrl:', originalUrl);
      window.location.href = originalUrl;
    } else {
      console.log('No originalUrl found, redirecting to /');
      window.location.href = '/';
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-gray-50 via-white to-gray-100 px-4">
      <div className="max-w-2xl w-full text-center">
        {/* Иконка */}
        <div className="mb-6 flex justify-center">
          <div className="relative">
            {/* Внешний круг с пульсацией */}
            <div className="absolute inset-0 rounded-full bg-red-100 animate-ping opacity-50"></div>
            <div className="absolute inset-0 rounded-full bg-red-200 animate-pulse opacity-30"></div>
            
            {/* Иконка */}
            <div className="relative bg-white rounded-full p-4 shadow-lg border-2 border-red-200">
              <AlertTriangle 
                className="w-12 h-12 text-red-500" 
                strokeWidth={2}
                fill="currentColor"
                fillOpacity={0.1}
              />
            </div>
          </div>
        </div>

        {/* Заголовок */}
        <h1 className="text-3xl md:text-4xl font-bold text-gray-900 mb-4">
          {t('errors.critical.title')}
        </h1>

        {/* Описание */}
        <p className="text-lg md:text-xl text-gray-600 mb-6">
          {t('errors.critical.description')}
        </p>

        {/* Дополнительная информация */}
        <div className="bg-blue-50 border-l-4 border-blue-400 p-4 mb-8 rounded-r-lg">
          <p className="text-blue-800 text-sm md:text-base">
            {t('errors.critical.info')}
          </p>
        </div>

        {/* Кнопки */}
        <div className="flex flex-col sm:flex-row gap-4 justify-center">
          <Button
            type="primary"
            size="large"
            icon={<ArrowLeftOutlined />}
            onClick={handleGoBack}
            className="min-w-[200px] h-12 text-base font-semibold"
          >
            {t('errors.critical.backButton')}
          </Button>
          
          <Button
            size="large"
            icon={<ReloadOutlined />}
            onClick={handleRefresh}
            className="min-w-[200px] h-12 text-base font-semibold"
          >
            {t('errors.critical.refreshButton')}
          </Button>
        </div>

        {/* Декоративные элементы */}
        <div className="absolute inset-0 overflow-hidden pointer-events-none -z-10">
          <div className="absolute top-1/4 left-1/4 w-64 h-64 bg-red-100 rounded-full mix-blend-multiply filter blur-xl opacity-20 animate-blob"></div>
          <div className="absolute top-1/3 right-1/4 w-64 h-64 bg-yellow-100 rounded-full mix-blend-multiply filter blur-xl opacity-20 animate-blob animation-delay-2000"></div>
          <div className="absolute bottom-1/4 left-1/3 w-64 h-64 bg-blue-100 rounded-full mix-blend-multiply filter blur-xl opacity-20 animate-blob animation-delay-4000"></div>
        </div>
      </div>

      <style>{`
        @keyframes blob {
          0%, 100% {
            transform: translate(0, 0) scale(1);
          }
          33% {
            transform: translate(30px, -50px) scale(1.1);
          }
          66% {
            transform: translate(-20px, 20px) scale(0.9);
          }
        }
        .animate-blob {
          animation: blob 7s infinite;
        }
        .animation-delay-2000 {
          animation-delay: 2s;
        }
        .animation-delay-4000 {
          animation-delay: 4s;
        }
      `}</style>
    </div>
  );
};

