import { useState, useEffect, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { Plus } from 'lucide-react';
import { Button, Input, message } from 'antd';
import {
  createSystemAdmin,
  getSystemAdmins,
  checkUserForPromotion,
  SystemAdmin,
  CreateSystemAdminRequest,
} from '../../../lib/api/systemAdmin';
import { PhoneInput } from '../../../components/auth/PhoneInput';
import DataTable from '../_components/ui/DataTable';
import Modal from '../_components/ui/Modal';
import FormField from '../_components/ui/FormField';
import { format } from 'date-fns';

export default function SystemAdminsPage() {
  const { t } = useTranslation('systemAdmin');
  const [admins, setAdmins] = useState<SystemAdmin[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [formData, setFormData] = useState<CreateSystemAdminRequest>({
    phone: '+7 (',
    email: '',
    iin: '',
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isCheckingUser, setIsCheckingUser] = useState(false);
  const [userCheckResult, setUserCheckResult] = useState<{
    found: boolean;
    canPromote: boolean;
    message?: string;
  } | null>(null);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      setIsLoading(true);
      const response = await getSystemAdmins();
      if (response.success) {
        setAdmins(response.data);
      }
    } catch (error) {
      console.error('Error loading admins:', error);
      message.error(t('admins.createModal.error'));
    } finally {
      setIsLoading(false);
    }
  };

  // Нормализация телефона для отправки на сервер
  const normalizePhone = (phone: string): string => {
    const digitsOnly = phone.replace(/\D/g, '');
    if (digitsOnly.startsWith('7') && digitsOnly.length === 11) {
      return digitsOnly;
    } else if (digitsOnly.startsWith('8') && digitsOnly.length === 11) {
      return '7' + digitsOnly.slice(1);
    } else if (digitsOnly.length === 10) {
      return '7' + digitsOnly;
    }
    return digitsOnly;
  };

  // Проверка пользователя в реальном времени
  const checkUser = useCallback(
    async (phone: string, email: string) => {
      // Проверяем, что телефон заполнен полностью
      if (phone.length < 18) {
        setUserCheckResult(null);
        return;
      }

      // Проверяем формат email
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!email || !emailRegex.test(email)) {
        setUserCheckResult(null);
        return;
      }

      try {
        setIsCheckingUser(true);
        const normalizedPhone = normalizePhone(phone);
        const response = await checkUserForPromotion({
          phone: normalizedPhone,
          email: email.trim(),
        });

        if (response.success && response.data) {
          const data = response.data;
          setUserCheckResult({
            found: data.found,
            canPromote: data.can_promote,
            message: data.error || (data.found && data.can_promote ? 'Пользователь найден и может быть повышен до системного админа' : ''),
          });

          // Устанавливаем ошибки, если пользователь не найден или не может быть повышен
          if (!data.found) {
            setErrors((prev) => ({
              ...prev,
              phone: 'Пользователь с таким телефоном или email не найден',
            }));
          } else if (!data.can_promote) {
            setErrors((prev) => ({
              ...prev,
              phone: data.error || 'Пользователь не может быть повышен до системного админа',
            }));
          } else {
            // Очищаем ошибки, если все хорошо
            setErrors((prev) => {
              const newErrors = { ...prev };
              delete newErrors.phone;
              return newErrors;
            });
          }
        }
      } catch (error: any) {
        console.error('Error checking user:', error);
        setUserCheckResult({
          found: false,
          canPromote: false,
          message: error.message || 'Ошибка при проверке пользователя',
        });
      } finally {
        setIsCheckingUser(false);
      }
    },
    []
  );

  // Debounce для проверки пользователя
  useEffect(() => {
    const timer = setTimeout(() => {
      if (formData.phone && formData.email) {
        checkUser(formData.phone, formData.email);
      }
    }, 500); // Задержка 500ms

    return () => clearTimeout(timer);
  }, [formData.phone, formData.email, checkUser]);

  const handlePhoneChange = (value: string) => {
    setFormData({ ...formData, phone: value });
    // Очищаем ошибку телефона при изменении
    setErrors((prev) => {
      const newErrors = { ...prev };
      delete newErrors.phone;
      return newErrors;
    });
  };

  const handleEmailChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData({ ...formData, email: e.target.value });
    // Очищаем ошибку email при изменении
    setErrors((prev) => {
      const newErrors = { ...prev };
      delete newErrors.email;
      return newErrors;
    });
  };

  const handleIinChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    // Разрешаем только цифры
    const value = e.target.value.replace(/\D/g, '').slice(0, 12);
    setFormData({ ...formData, iin: value });
    // Очищаем ошибку ИИН при изменении
    setErrors((prev) => {
      const newErrors = { ...prev };
      delete newErrors.iin;
      return newErrors;
    });
  };

  const handleSubmit = async () => {
    const newErrors: Record<string, string> = {};

    // Валидация телефона
    if (!formData.phone.trim() || formData.phone.length < 18) {
      newErrors.phone = 'Введите полный номер телефона';
    }

    // Валидация email
    if (!formData.email.trim()) {
      newErrors.email = 'Обязательное поле';
    } else {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(formData.email)) {
        newErrors.email = 'Некорректный формат email';
      }
    }

    // Валидация ИИН
    if (!formData.iin.trim()) {
      newErrors.iin = 'Обязательное поле';
    } else if (formData.iin.length !== 12) {
      newErrors.iin = 'ИИН должен содержать 12 цифр';
    }

    // Проверяем результат проверки пользователя
    if (userCheckResult && (!userCheckResult.found || !userCheckResult.canPromote)) {
      newErrors.phone = userCheckResult.message || 'Пользователь не может быть повышен до системного админа';
    }

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    try {
      setIsSubmitting(true);
      const normalizedPhone = normalizePhone(formData.phone);
      const response = await createSystemAdmin({
        phone: normalizedPhone,
        email: formData.email.trim(),
        iin: formData.iin.trim(),
      });

      if (response.success) {
        message.success(t('admins.createModal.success'));
        setIsModalOpen(false);
        setFormData({
          phone: '+7 (',
          email: '',
          iin: '',
        });
        setErrors({});
        setUserCheckResult(null);
        loadData();
      }
    } catch (error: any) {
      message.error(error.message || t('admins.createModal.error'));
    } finally {
      setIsSubmitting(false);
    }
  };

  const columns = [
    {
      key: 'name',
      title: t('admins.table.name'),
      render: (admin: SystemAdmin) => (
        <span className="font-medium text-primary-900">
          {[admin.last_name, admin.first_name, admin.middle_name]
            .filter(Boolean)
            .join(' ')}
        </span>
      ),
    },
    {
      key: 'phone',
      title: t('admins.table.phone'),
      render: (admin: SystemAdmin) => admin.phone,
    },
    {
      key: 'email',
      title: t('admins.table.email'),
      render: (admin: SystemAdmin) => admin.email || '-',
    },
    {
      key: 'iin',
      title: t('admins.table.iin'),
      render: (admin: SystemAdmin) => admin.iin || '-',
    },
    {
      key: 'created_at',
      title: t('admins.table.createdAt'),
      render: (admin: SystemAdmin) => format(new Date(admin.created_at), 'dd.MM.yyyy'),
    },
  ];

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-primary-900">{t('admins.title')}</h1>
        <Button
          type="primary"
          icon={<Plus className="h-4 w-4" />}
          onClick={() => setIsModalOpen(true)}
        >
          {t('admins.create')}
        </Button>
      </div>

      <DataTable
        columns={columns}
        data={admins}
        isLoading={isLoading}
        emptyMessage={t('common.noData')}
      />

      <Modal
        isOpen={isModalOpen}
        onClose={() => {
          setIsModalOpen(false);
          setFormData({
            phone: '+7 (',
            email: '',
            iin: '',
          });
          setErrors({});
          setUserCheckResult(null);
        }}
        title={t('admins.createModal.title')}
        footer={
          <div className="flex justify-end space-x-3">
            <Button onClick={() => setIsModalOpen(false)}>
              {t('admins.createModal.buttons.cancel')}
            </Button>
            <Button type="primary" onClick={handleSubmit} loading={isSubmitting}>
              {t('admins.createModal.buttons.create')}
            </Button>
          </div>
        }
      >
        <FormField
          label={t('admins.createModal.fields.phone')}
          required
          error={errors.phone}
          extra={
            isCheckingUser
              ? t('common.loading') || 'Проверка...'
              : userCheckResult?.found && userCheckResult.canPromote
              ? '✓ Пользователь найден и может быть повышен'
              : userCheckResult?.found && !userCheckResult.canPromote
              ? userCheckResult.message || 'Пользователь не может быть повышен'
              : ''
          }
        >
          <PhoneInput
            value={formData.phone}
            onChange={handlePhoneChange}
            autoComplete="username"
          />
        </FormField>

        <FormField
          label={t('admins.createModal.fields.email')}
          required
          error={errors.email}
        >
          <Input
            type="email"
            value={formData.email}
            onChange={handleEmailChange}
            placeholder={t('admins.createModal.fields.emailPlaceholder')}
          />
        </FormField>

        <FormField
          label={t('admins.createModal.fields.iin')}
          required
          error={errors.iin}
        >
          <Input
            value={formData.iin}
            onChange={handleIinChange}
            placeholder={t('admins.createModal.fields.iinPlaceholder')}
            maxLength={12}
          />
        </FormField>
      </Modal>
    </div>
  );
}
