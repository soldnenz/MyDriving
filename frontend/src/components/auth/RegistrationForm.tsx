import React, { useState, useEffect } from 'react'
import { Form, Input, Button, Steps, Space, Typography } from 'antd'
import { UserOutlined, LockOutlined, CheckCircleOutlined, ArrowLeftOutlined, ArrowRightOutlined } from '@ant-design/icons'
import { PhoneInput } from './PhoneInput'
import { useLanguage } from '../../contexts/LanguageContext'
import { useAlert } from '../../contexts/AlertContext'
import { register, checkPhone } from '../../lib/api/auth'
import { ApiError, getStatusCodeFromErrorCode } from '../../lib/api/errors'
import { useErrorHandler } from '../../lib/api/errorHandler'
import { useNavigate } from 'react-router-dom'

const { Title, Paragraph } = Typography

type RegistrationData = {
  phone: string
  firstName: string
  lastName: string
  middleName?: string
  password: string
  confirmPassword: string
}

export const RegistrationForm: React.FC = () => {
  const { t } = useLanguage()
  const { showError, showSuccess } = useAlert()
  const { handleError } = useErrorHandler()
  const navigate = useNavigate()
  const [form] = Form.useForm()
  const [currentStep, setCurrentStep] = useState(0)
  const [loading, setLoading] = useState(false)
  const [checkingPhone, setCheckingPhone] = useState(false)
  const [phoneValid, setPhoneValid] = useState(false)
  const [phoneExists, setPhoneExists] = useState(false)
  // Сохраняем значения между шагами
  const [formData, setFormData] = useState<Partial<RegistrationData>>({})

  // Синхронизируем значения формы с сохраненными данными при изменении шага
  useEffect(() => {
    if (Object.keys(formData).length > 0) {
      console.log('[RegistrationForm] useEffect - syncing form with formData:', formData)
      console.log('[RegistrationForm] useEffect - currentStep:', currentStep)
      // Восстанавливаем значения формы из сохраненных данных
      form.setFieldsValue(formData)
      
      // Проверяем значения после синхронизации
      setTimeout(() => {
        const syncedValues = form.getFieldsValue()
        console.log('[RegistrationForm] useEffect - form values after sync:', syncedValues)
        console.log('[RegistrationForm] useEffect - phone after sync:', syncedValues.phone)
      }, 50)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentStep])

  const steps = [
    {
      title: t('auth.register.steps.phone'),
    },
    {
      title: t('auth.register.steps.personalInfo'),
    },
    {
      title: t('auth.register.steps.password'),
    },
  ]


  // Проверка телефона через API
  const validatePhoneWithBackend = async (phone: string): Promise<{ valid: boolean; exists: boolean; message?: string }> => {
    if (!phone || phone.length < 18) {
      return { valid: false, exists: false }
    }

    try {
      setCheckingPhone(true)
      const response = await checkPhone(phone)
      
      if (response.success && response.data) {
        return {
          valid: response.data.valid,
          exists: response.data.exists,
          message: response.data.message
        }
      }
      return { valid: false, exists: false }
    } catch (error) {
      console.error('Error checking phone:', error)
      return { valid: false, exists: false }
    } finally {
      setCheckingPhone(false)
    }
  }

  const validateStep = async (): Promise<boolean> => {
    try {
      if (currentStep === 0) {
        await form.validateFields(['phone'])
        
        // Дополнительная проверка через бэкенд
        const phoneValue = form.getFieldValue('phone')
        if (phoneValue && phoneValue.length === 18) {
          const phoneCheck = await validatePhoneWithBackend(phoneValue)
          
          if (!phoneCheck.valid) {
            form.setFields([{
              name: 'phone',
              errors: [phoneCheck.message || t('auth.register.validation.phoneInvalid')]
            }])
            setPhoneValid(false)
            return false
          }
          
          if (phoneCheck.exists) {
            form.setFields([{
              name: 'phone',
              errors: [t('auth.register.validation.phoneExists') || 'Пользователь с таким номером телефона уже существует']
            }])
            setPhoneExists(true)
            setPhoneValid(false)
            return false
          }
          
          setPhoneValid(true)
          setPhoneExists(false)
        } else {
          setPhoneValid(false)
          return false
        }
      } else if (currentStep === 1) {
        await form.validateFields(['lastName', 'firstName'])
      } else if (currentStep === 2) {
        await form.validateFields(['password', 'confirmPassword'])
      }
      return true
    } catch (error) {
      return false
    }
  }

  const handleNext = async () => {
    const isValid = await validateStep()
    if (isValid) {
      // Получаем все значения формы перед переходом и сохраняем в state
      const currentValues = form.getFieldsValue() as Partial<RegistrationData>
      console.log('[RegistrationForm] handleNext - currentStep:', currentStep)
      console.log('[RegistrationForm] handleNext - form values before step change:', currentValues)
      console.log('[RegistrationForm] handleNext - phone value:', currentValues.phone)
      
      // Сохраняем значения в state
      setFormData(prev => ({
        ...prev,
        ...currentValues
      }))
      
      setCurrentStep(prev => {
        const nextStep = prev + 1
        console.log('[RegistrationForm] handleNext - changing step from', prev, 'to', nextStep)
        // Проверяем значения после изменения шага
        setTimeout(() => {
          const valuesAfterStepChange = form.getFieldsValue()
          console.log('[RegistrationForm] handleNext - form values after step change:', valuesAfterStepChange)
          console.log('[RegistrationForm] handleNext - phone value after step change:', valuesAfterStepChange.phone)
          console.log('[RegistrationForm] handleNext - formData state:', formData)
        }, 100)
        return nextStep
      })
    } else {
      console.log('[RegistrationForm] handleNext - validation failed')
    }
  }

  const handlePrev = () => {
    // Сохраняем текущие значения перед возвратом
    const currentValues = form.getFieldsValue() as Partial<RegistrationData>
    console.log('[RegistrationForm] handlePrev - currentStep:', currentStep)
    console.log('[RegistrationForm] handlePrev - form values:', currentValues)
    console.log('[RegistrationForm] handlePrev - phone value:', currentValues.phone)
    
    // Сохраняем значения в state
    setFormData(prev => ({
      ...prev,
      ...currentValues
    }))
    
    setCurrentStep(prev => {
      const nextStep = prev - 1
      // Восстанавливаем значения формы при возврате на предыдущий шаг
      setTimeout(() => {
        const valuesToRestore = { ...formData, ...currentValues }
        console.log('[RegistrationForm] handlePrev - restoring values:', valuesToRestore)
        form.setFieldsValue(valuesToRestore)
      }, 50)
      return nextStep
    })
  }

  const handleSubmit = async (values: RegistrationData) => {
    setLoading(true)
    try {
      // Получаем все значения формы, так как между шагами значения могут не передаваться
      const allValues = form.getFieldsValue() as RegistrationData
      
      // Логи для отладки
      console.log('[RegistrationForm] handleSubmit called')
      console.log('[RegistrationForm] values from onFinish:', values)
      console.log('[RegistrationForm] allValues from form.getFieldsValue():', allValues)
      console.log('[RegistrationForm] formData state:', formData)
      console.log('[RegistrationForm] currentStep:', currentStep)
      
      // Используем значения из формы, state или параметра values (в порядке приоритета)
      const formValues: RegistrationData = {
        phone: allValues.phone || formData.phone || values.phone,
        firstName: allValues.firstName || formData.firstName || values.firstName,
        lastName: allValues.lastName || formData.lastName || values.lastName,
        middleName: allValues.middleName || formData.middleName || values.middleName,
        password: allValues.password || formData.password || values.password,
        confirmPassword: allValues.confirmPassword || formData.confirmPassword || values.confirmPassword,
      }

      console.log('[RegistrationForm] formValues after merge:', formValues)
      console.log('[RegistrationForm] phone value:', formValues.phone, 'type:', typeof formValues.phone)

      // Проверяем, что все обязательные поля заполнены
      if (!formValues.phone || typeof formValues.phone !== 'string') {
        console.error('[RegistrationForm] Phone validation failed:', {
          phone: formValues.phone,
          type: typeof formValues.phone,
          allValues,
          values
        })
        showError(t('auth.register.validation.phoneRequired') || 'Введите номер телефона')
        setLoading(false)
        return
      }

      const phoneTrimmed = formValues.phone.trim()
      
      // Проверяем, что телефон не пустой и не является placeholder
      if (phoneTrimmed === '' || 
          phoneTrimmed === '+7 (' || 
          phoneTrimmed.length < 18 ||
          phoneTrimmed.toLowerCase().includes('введите') ||
          phoneTrimmed.toLowerCase().includes('номер')) {
        showError(t('auth.register.validation.phoneRequired') || 'Введите номер телефона')
        setLoading(false)
        return
      }

      if (!formValues.firstName || typeof formValues.firstName !== 'string' || formValues.firstName.trim() === '') {
        showError(t('auth.register.validation.firstNameRequired') || 'Введите имя')
        setLoading(false)
        return
      }

      if (!formValues.lastName || typeof formValues.lastName !== 'string' || formValues.lastName.trim() === '') {
        showError(t('auth.register.validation.lastNameRequired') || 'Введите фамилию')
        setLoading(false)
        return
      }

      if (!formValues.password || typeof formValues.password !== 'string' || formValues.password.trim() === '') {
        showError(t('auth.register.validation.passwordRequired') || 'Введите пароль')
        setLoading(false)
        return
      }

      // Нормализуем телефон: убираем все нецифровые символы, оставляем только цифры
      // Бэкенд ожидает формат: 7XXXXXXXXXX (11 цифр, только цифры, без +)
      const phoneDigits = phoneTrimmed.replace(/\D/g, '')
      
      // Проверяем, что после удаления форматирования осталось достаточно цифр (минимум 10 для казахстанского номера)
      if (phoneDigits.length < 10 || phoneDigits.length > 11) {
        showError(t('auth.register.validation.phoneInvalid') || 'Неверный формат номера телефона')
        setLoading(false)
        return
      }
      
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

      const response = await register({
        phone: normalizedPhone,
        email: null, // Можно добавить поле email позже
        password: formValues.password,
        first_name: formValues.firstName,
        last_name: formValues.lastName,
        middle_name: formValues.middleName || null,
        iin: null, // Можно добавить поле ИИН позже
      })

      if (response.success) {
        // Сохраняем данные для автозаполнения браузера
        // Используем подход через установку значений в существующие поля формы
        try {
          // Находим или создаем поля для автозаполнения
          const phoneInput = document.querySelector('input[name="phone"]') as HTMLInputElement;
          const passwordInput = document.querySelector('input[type="password"][name="password"]') as HTMLInputElement;
          
          if (phoneInput) {
            phoneInput.setAttribute('autocomplete', 'username');
            phoneInput.value = normalizedPhone;
          }
          
          if (passwordInput) {
            passwordInput.setAttribute('autocomplete', 'new-password');
            passwordInput.value = formValues.password;
          }
          
          // Триггерим события для сохранения в браузер (без submit)
          if (phoneInput) {
            phoneInput.dispatchEvent(new Event('input', { bubbles: true }));
            phoneInput.dispatchEvent(new Event('change', { bubbles: true }));
          }
          
          if (passwordInput) {
            passwordInput.dispatchEvent(new Event('input', { bubbles: true }));
            passwordInput.dispatchEvent(new Event('change', { bubbles: true }));
          }
        } catch (error) {
          console.warn('Failed to save credentials to browser:', error);
        }
        
        showSuccess(t('auth.register.success.title') || 'Регистрация успешна')
        
        // Перенаправляем на страницу курсанта
        setTimeout(() => {
          navigate('/cursant')
        }, 1000)
      } else {
        // Если регистрация не удалась, проверяем причину
        const apiError = new ApiError(
          response.code,
          response.message,
          getStatusCodeFromErrorCode(response.code),
          response
        )
        
        // Если телефон уже существует, показываем специальное сообщение
        if (response.code === 'AUTH_003' || response.message.includes('уже существует')) {
          form.setFields([{
            name: 'phone',
            errors: [t('auth.register.validation.phoneExists') || 'Пользователь с таким номером телефона уже существует']
          }])
          setCurrentStep(0) // Возвращаем на шаг с телефоном
        }
        
        const errorMessage = handleError(apiError)
        showError(errorMessage)
      }
    } catch (error) {
      const errorMessage = error instanceof ApiError 
        ? handleError(error)
        : (error instanceof Error ? error.message : t('auth.register.error')) || 'Ошибка регистрации'
      showError(errorMessage)
    } finally {
      setLoading(false)
    }
  }

  const renderStepContent = () => {
    if (currentStep === 3) {
      return (
        <div style={{ textAlign: 'center', padding: '32px 0' }}>
          <CheckCircleOutlined style={{ fontSize: 64, color: '#52c41a', marginBottom: 16 }} />
          <Title level={3} style={{ marginBottom: 8 }}>
            {t('auth.register.success.title')}
          </Title>
          <Paragraph style={{ color: '#6b7280', marginBottom: 24 }}>
            {t('auth.register.success.message')}
          </Paragraph>
          <Button
            type="primary"
            size="large"
            onClick={() => window.location.reload()}
          >
            {t('auth.login.tab')}
          </Button>
        </div>
      )
    }

    return (
      <Form
        form={form}
        name="register"
        onFinish={currentStep === 2 ? handleSubmit : handleNext}
        layout="vertical"
        size="large"
        requiredMark={false}
        preserve={true}
        initialValues={formData}
        autoComplete="off"
      >
        {/* Поле телефона - всегда в форме для сохранения значения */}
        {currentStep === 0 && (
          <Form.Item
            name="phone"
            label={t('auth.register.steps.phone')}
            validateTrigger={['onBlur', 'onChange']}
            validateFirst={true}
            rules={[
              { required: true, message: t('auth.register.validation.phoneRequired') },
              {
                validator: async (_, value) => {
                  if (!value) {
                    setPhoneValid(false)
                    return Promise.resolve()
                  }
                  // Check if phone is complete (18 characters: +7 (XXX) XXX-XX-XX)
                  if (value.length < 18) {
                    setPhoneValid(false)
                    return Promise.reject(new Error(t('auth.register.validation.phoneInvalid')))
                  }
                  const phoneRegex = /^\+7 \(\d{3}\) \d{3}-\d{2}-\d{2}$/
                  if (!phoneRegex.test(value)) {
                    setPhoneValid(false)
                    return Promise.reject(new Error(t('auth.register.validation.phoneInvalid')))
                  }
                  
                  // Проверка через бэкенд при полном вводе
                  if (value.length === 18) {
                    const phoneCheck = await validatePhoneWithBackend(value)
                    if (!phoneCheck.valid) {
                      setPhoneValid(false)
                      return Promise.reject(new Error(phoneCheck.message || t('auth.register.validation.phoneInvalid')))
                    }
                    if (phoneCheck.exists) {
                      setPhoneExists(true)
                      setPhoneValid(false)
                      return Promise.reject(new Error(t('auth.register.validation.phoneExists') || 'Пользователь с таким номером телефона уже существует'))
                    }
                    setPhoneValid(true)
                    setPhoneExists(false)
                  }
                  
                  return Promise.resolve()
                }
              }
            ]}
            preserve={true}
            extra={checkingPhone ? t('common.loading') || 'Проверка...' : (phoneValid && !phoneExists ? t('auth.register.validation.phoneAvailable') || 'Номер доступен' : '')}
          >
            <PhoneInput autoComplete="username" />
          </Form.Item>
        )}

        {/* Скрытое поле телефона на других шагах для сохранения значения */}
        {currentStep !== 0 && (
          <Form.Item name="phone" preserve={true} style={{ display: 'none' }}>
            <Input type="hidden" />
          </Form.Item>
        )}

        {currentStep === 1 && (
          <Space orientation="vertical" size="middle" style={{ width: '100%' }}>
            <Form.Item
              name="lastName"
              label={t('auth.register.fields.lastName')}
              rules={[
                { required: true, message: t('auth.register.validation.lastNameRequired') },
                {
                  pattern: /^[А-Яа-яA-Za-zӘәҒғҚқҢңӨөҰұҮүҺһІі\s-]+$/,
                  message: t('auth.register.validation.nameInvalidCharacters')
                }
              ]}
            >
              <Input
                prefix={<UserOutlined />}
                placeholder={t('auth.register.placeholders.lastName')}
              />
            </Form.Item>

            <Form.Item
              name="firstName"
              label={t('auth.register.fields.firstName')}
              rules={[
                { required: true, message: t('auth.register.validation.firstNameRequired') },
                {
                  pattern: /^[А-Яа-яA-Za-zӘәҒғҚқҢңӨөҰұҮүҺһІі\s-]+$/,
                  message: t('auth.register.validation.nameInvalidCharacters')
                }
              ]}
            >
              <Input
                prefix={<UserOutlined />}
                placeholder={t('auth.register.placeholders.firstName')}
              />
            </Form.Item>

            <Form.Item
              name="middleName"
              label={
                <>
                  {t('auth.register.fields.middleName')}{' '}
                  <span style={{ color: '#9ca3af', fontSize: 12 }}>({t('auth.register.fields.optional')})</span>
                </>
              }
              rules={[
                {
                  pattern: /^[А-Яа-яA-Za-zӘәҒғҚқҢңӨөҰұҮүҺһІі\s-]*$/,
                  message: t('auth.register.validation.nameInvalidCharacters')
                }
              ]}
            >
              <Input
                prefix={<UserOutlined />}
                placeholder={t('auth.register.placeholders.middleName')}
              />
            </Form.Item>
          </Space>
        )}

        {currentStep === 2 && (
          <Space orientation="vertical" size="middle" style={{ width: '100%' }}>
            <Form.Item
              name="password"
              label={t('auth.register.steps.password')}
              rules={[
                { required: true, message: t('auth.register.validation.passwordRequired') },
                {
                  validator: (_, value) => {
                    if (!value) {
                      return Promise.resolve();
                    }
                    if (value.length < 6) {
                      return Promise.reject(new Error(t('auth.register.validation.passwordTooShort')));
                    }
                    if (value.length > 64) {
                      return Promise.reject(new Error(t('auth.register.validation.passwordTooLong')));
                    }
                    return Promise.resolve();
                  }
                },
                {
                  pattern: /^[a-zA-Z0-9_!]+$/,
                  message: t('auth.register.validation.passwordInvalid')
                }
              ]}
              help={t('auth.register.validation.passwordHelp')}
            >
              <Input.Password
                prefix={<LockOutlined />}
                placeholder={t('auth.register.placeholders.password')}
                autoComplete="new-password"
              />
            </Form.Item>

            <Form.Item
              name="confirmPassword"
              label={t('auth.register.placeholders.confirmPassword')}
              dependencies={['password']}
              rules={[
                { required: true, message: t('auth.register.validation.confirmRequired') },
                ({ getFieldValue }) => ({
                  validator(_, value) {
                    if (!value || getFieldValue('password') === value) {
                      return Promise.resolve()
                    }
                    return Promise.reject(new Error(t('auth.register.validation.passwordsMismatch')))
                  },
                }),
              ]}
            >
              <Input.Password
                prefix={<LockOutlined />}
                placeholder={t('auth.register.placeholders.confirmPassword')}
                autoComplete="new-password"
              />
            </Form.Item>
          </Space>
        )}

        <Form.Item style={{ marginTop: 24, marginBottom: 0 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            {currentStep > 0 ? (
              <Button
                icon={<ArrowLeftOutlined />}
                onClick={handlePrev}
              >
                {t('auth.register.button.previous')}
              </Button>
            ) : (
              <div></div>
            )}

            {currentStep < 2 ? (
              <Button
                type="primary"
                icon={<ArrowRightOutlined />}
                onClick={handleNext}
                htmlType="button"
                disabled={currentStep === 0 && (!phoneValid || phoneExists || checkingPhone)}
              >
                {t('auth.register.button.next')}
              </Button>
            ) : (
              <Button
                type="primary"
                htmlType="submit"
                icon={<CheckCircleOutlined />}
                loading={loading}
              >
                {t('auth.register.button.submit')}
              </Button>
            )}
          </div>
        </Form.Item>
      </Form>
    )
  }

  return (
    <div style={{ width: '100%' }}>
      <div style={{ marginBottom: 32, width: '100%', overflow: 'visible' }}>
        <Steps
          current={currentStep}
          items={steps}
          style={{ 
            width: '100%',
          }}
        />
      </div>
      {renderStepContent()}
    </div>
  )
}
