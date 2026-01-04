import React, { useState } from 'react'
import { Form, Input, Button } from 'antd'
import { LockOutlined, LoginOutlined } from '@ant-design/icons'
import { PhoneInput } from './PhoneInput'
import { useLanguage } from '../../contexts/LanguageContext'
import { useAlert } from '../../contexts/AlertContext'
import { login } from '../../lib/api/auth'
import { ApiError } from '../../lib/api/errors'
import { useErrorHandler } from '../../lib/api/errorHandler'
import { useNavigate } from 'react-router-dom'

type LoginData = {
  phone: string
  password: string
}

export const LoginForm: React.FC = () => {
  const { t } = useLanguage()
  const { showError, showSuccess } = useAlert()
  const { handleError } = useErrorHandler()
  const navigate = useNavigate()
  const [form] = Form.useForm()
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (values: LoginData) => {
    setLoading(true)
    try {
      // Нормализуем телефон: убираем все нецифровые символы, оставляем только цифры
      // Бэкенд ожидает формат: 7XXXXXXXXXX (11 цифр, только цифры, без +)
      const phoneDigits = values.phone.replace(/\D/g, '')
      
      let normalizedPhone: string
      if (phoneDigits.startsWith('7') && phoneDigits.length === 11) {
        // Уже правильный формат: 7XXXXXXXXXX
        normalizedPhone = phoneDigits
      } else if (phoneDigits.startsWith('8') && phoneDigits.length === 11) {
        // Заменяем 8 на 7
        normalizedPhone = '7' + phoneDigits.slice(1)
      } else if (phoneDigits.length === 10) {
        // Если 10 цифр, добавляем 7
        normalizedPhone = '7' + phoneDigits
      } else {
        showError(t('auth.register.validation.phoneInvalid') || 'Неверный формат номера телефона')
        setLoading(false)
        return
      }

      const response = await login({
        phone: normalizedPhone,
        password: values.password,
      })

      if (response.success) {
        showSuccess(t('auth.login.success') || 'Вход выполнен успешно')
        // Перенаправляем на главную страницу приложения
        setTimeout(() => {
          navigate('/cursant')
        }, 500)
      }
    } catch (error) {
      const errorMessage = error instanceof ApiError 
        ? handleError(error)
        : t('auth.login.error') || 'Ошибка входа'
      showError(errorMessage)
    } finally {
      setLoading(false)
    }
  }

  return (
    <Form
      form={form}
      name="login"
      onFinish={handleSubmit}
      layout="vertical"
      size="large"
      requiredMark={false}
    >
      <Form.Item
        name="phone"
        label={t('auth.register.steps.phone')}
        validateTrigger={['onBlur', 'onSubmit']}
        rules={[
          { required: true, message: t('auth.register.validation.phoneRequired') },
          {
            validator: (_, value) => {
              if (!value) {
                return Promise.resolve()
              }
              // Check if phone is complete (18 characters: +7 (XXX) XXX-XX-XX)
              if (value.length < 18) {
                return Promise.reject(new Error(t('auth.register.validation.phoneInvalid')))
              }
              const phoneRegex = /^\+7 \(\d{3}\) \d{3}-\d{2}-\d{2}$/
              if (phoneRegex.test(value)) {
                return Promise.resolve()
              }
              return Promise.reject(new Error(t('auth.register.validation.phoneInvalid')))
            }
          }
        ]}
      >
        <PhoneInput autoComplete="username" />
      </Form.Item>

      <Form.Item
        name="password"
        label={t('auth.register.steps.password')}
        rules={[
          { required: true, message: t('auth.register.validation.passwordRequired') }
        ]}
      >
        <Input.Password
          prefix={<LockOutlined />}
          placeholder={t('auth.register.placeholders.password')}
          autoComplete="current-password"
        />
      </Form.Item>

      <Form.Item style={{ marginBottom: 8 }}>
        <a 
          href="#" 
          style={{ 
            color: '#1890ff',
            fontSize: 14,
            textDecoration: 'none'
          }}
          onMouseEnter={(e) => e.currentTarget.style.textDecoration = 'underline'}
          onMouseLeave={(e) => e.currentTarget.style.textDecoration = 'none'}
        >
          {t('auth.login.forgotPassword')}
        </a>
      </Form.Item>

      <Form.Item>
        <Button
          type="primary"
          htmlType="submit"
          block
          icon={<LoginOutlined />}
          loading={loading}
          size="large"
        >
          {t('auth.login.button')}
        </Button>
      </Form.Item>
    </Form>
  )
}
