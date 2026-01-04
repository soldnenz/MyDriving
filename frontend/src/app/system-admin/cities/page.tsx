import { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Plus } from 'lucide-react';
import { Button, Input, message } from 'antd';
import { createCity, CreateCityRequest } from '../../../lib/api/systemAdmin';
import { getCities, City } from '../../../lib/api/public';
import DataTable from '../_components/ui/DataTable';
import Modal from '../_components/ui/Modal';
import FormField from '../_components/ui/FormField';
import { format } from 'date-fns';

export default function CitiesPage() {
  const { t } = useTranslation('systemAdmin');
  const [cities, setCities] = useState<City[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [formData, setFormData] = useState<CreateCityRequest>({
    name_ru: '',
    name_en: '',
    name_kz: '',
    timezone: '',
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      setIsLoading(true);
      const response = await getCities();
      if (response.success) {
        setCities(response.data);
      }
    } catch (error) {
      console.error('Error loading cities:', error);
      message.error(t('cities.createModal.error'));
    } finally {
      setIsLoading(false);
    }
  };

  const handleSubmit = async () => {
    const newErrors: Record<string, string> = {};
    if (!formData.name_ru.trim()) {
      newErrors.name_ru = 'Обязательное поле';
    }
    if (!formData.name_en.trim()) {
      newErrors.name_en = 'Обязательное поле';
    }
    if (!formData.name_kz.trim()) {
      newErrors.name_kz = 'Обязательное поле';
    }
    if (!formData.timezone.trim()) {
      newErrors.timezone = 'Обязательное поле';
    }

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    try {
      setIsSubmitting(true);
      const response = await createCity(formData);
      if (response.success) {
        message.success(t('cities.createModal.success'));
        setIsModalOpen(false);
        setFormData({
          name_ru: '',
          name_en: '',
          name_kz: '',
          timezone: '',
        });
        setErrors({});
        loadData();
      }
    } catch (error: any) {
      message.error(error.message || t('cities.createModal.error'));
    } finally {
      setIsSubmitting(false);
    }
  };

  const columns = [
    {
      key: 'name_ru',
      title: t('cities.table.nameRu'),
      render: (city: City) => (
        <span className="font-medium text-primary-900">{city.name_ru}</span>
      ),
    },
    {
      key: 'name_en',
      title: t('cities.table.nameEn'),
      render: (city: City) => city.name_en,
    },
    {
      key: 'timezone',
      title: t('cities.table.timezone'),
      render: (city: City) => city.timezone,
    },
    {
      key: 'created_at',
      title: t('cities.table.createdAt'),
      render: (city: City) => format(new Date(city.created_at), 'dd.MM.yyyy'),
    },
  ];

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-primary-900">{t('cities.title')}</h1>
        <Button
          type="primary"
          icon={<Plus className="h-4 w-4" />}
          onClick={() => setIsModalOpen(true)}
        >
          {t('cities.create')}
        </Button>
      </div>

      <DataTable
        columns={columns}
        data={cities}
        isLoading={isLoading}
        emptyMessage={t('common.noData')}
      />

      <Modal
        isOpen={isModalOpen}
        onClose={() => {
          setIsModalOpen(false);
          setFormData({
            name_ru: '',
            name_en: '',
            name_kz: '',
            timezone: '',
          });
          setErrors({});
        }}
        title={t('cities.createModal.title')}
        footer={
          <div className="flex justify-end space-x-3">
            <Button onClick={() => setIsModalOpen(false)}>
              {t('cities.createModal.buttons.cancel')}
            </Button>
            <Button type="primary" onClick={handleSubmit} loading={isSubmitting}>
              {t('cities.createModal.buttons.create')}
            </Button>
          </div>
        }
      >
        <FormField label={t('cities.createModal.fields.nameRu')} required error={errors.name_ru}>
          <Input
            value={formData.name_ru}
            onChange={(e) => setFormData({ ...formData, name_ru: e.target.value })}
            placeholder={t('cities.createModal.fields.nameRuPlaceholder')}
          />
        </FormField>

        <FormField label={t('cities.createModal.fields.nameEn')} required error={errors.name_en}>
          <Input
            value={formData.name_en}
            onChange={(e) => setFormData({ ...formData, name_en: e.target.value })}
            placeholder={t('cities.createModal.fields.nameEnPlaceholder')}
          />
        </FormField>

        <FormField label={t('cities.createModal.fields.nameKz')} required error={errors.name_kz}>
          <Input
            value={formData.name_kz}
            onChange={(e) => setFormData({ ...formData, name_kz: e.target.value })}
            placeholder={t('cities.createModal.fields.nameKzPlaceholder')}
          />
        </FormField>

        <FormField
          label={t('cities.createModal.fields.timezone')}
          required
          error={errors.timezone}
        >
          <Input
            value={formData.timezone}
            onChange={(e) => setFormData({ ...formData, timezone: e.target.value })}
            placeholder={t('cities.createModal.fields.timezonePlaceholder')}
          />
        </FormField>
      </Modal>
    </div>
  );
}

