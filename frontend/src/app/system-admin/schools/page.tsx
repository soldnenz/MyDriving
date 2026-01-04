import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Plus } from 'lucide-react';
import { Button } from 'antd';
import { getSchools, createSchool, School, CreateSchoolRequest } from '../../../lib/api/systemAdmin';
import DataTable from '../_components/ui/DataTable';
import StatusChip from '../_components/ui/StatusChip';
import Modal from '../_components/ui/Modal';
import FormField from '../_components/ui/FormField';
import { Input, Select, message } from 'antd';
import { getCities, City } from '../../../lib/api/public';
import { format } from 'date-fns';

export default function SchoolsPage() {
  const { t } = useTranslation('systemAdmin');
  const [schools, setSchools] = useState<School[]>([]);
  const [cities, setCities] = useState<City[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [formData, setFormData] = useState<CreateSchoolRequest>({
    name: '',
    bin: null,
    phone: '',
    admin_iin: '',
    admin_phone: '',
    city_ids: [],
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      setIsLoading(true);
      const [schoolsRes, citiesRes] = await Promise.all([
        getSchools(),
        getCities(),
      ]);

      if (schoolsRes.success) {
        setSchools(schoolsRes.data);
      }
      if (citiesRes.success) {
        setCities(citiesRes.data);
      }
    } catch (error) {
      console.error('Error loading data:', error);
      message.error(t('schools.createModal.error'));
    } finally {
      setIsLoading(false);
    }
  };

  const handleSubmit = async () => {
    // Validation
    const newErrors: Record<string, string> = {};
    if (!formData.name.trim()) {
      newErrors.name = 'Обязательное поле';
    }
    if (!formData.phone.trim()) {
      newErrors.phone = 'Обязательное поле';
    }
    if (!formData.admin_iin.trim()) {
      newErrors.admin_iin = 'Обязательное поле';
    }
    if (!formData.admin_phone.trim()) {
      newErrors.admin_phone = 'Обязательное поле';
    }
    if (formData.city_ids.length === 0) {
      newErrors.city_ids = 'Выберите хотя бы один город';
    }

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    try {
      setIsSubmitting(true);
      const response = await createSchool(formData);
      if (response.success) {
        message.success(t('schools.createModal.success'));
        setIsModalOpen(false);
        setFormData({
          name: '',
          bin: null,
          phone: '',
          admin_iin: '',
          admin_phone: '',
          city_ids: [],
        });
        setErrors({});
        loadData();
      }
    } catch (error: any) {
      message.error(error.message || t('schools.createModal.error'));
    } finally {
      setIsSubmitting(false);
    }
  };

  const columns = [
    {
      key: 'name',
      title: t('schools.table.name'),
      render: (school: School) => (
        <span className="font-medium text-primary-900">{school.name}</span>
      ),
    },
    {
      key: 'bin',
      title: t('schools.table.bin'),
      render: (school: School) => school.bin || '-',
    },
    {
      key: 'phone',
      title: t('schools.table.phone'),
      render: (school: School) => school.phone,
    },
    {
      key: 'is_active',
      title: t('schools.table.status'),
      render: (school: School) => (
        <StatusChip
          status={school.is_active ? 'active' : 'inactive'}
          label={school.is_active ? t('schools.status.active') : t('schools.status.inactive')}
        />
      ),
    },
    {
      key: 'created_at',
      title: t('schools.table.createdAt'),
      render: (school: School) => format(new Date(school.created_at), 'dd.MM.yyyy'),
    },
  ];

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-primary-900">{t('schools.title')}</h1>
        <Button
          type="primary"
          icon={<Plus className="h-4 w-4" />}
          onClick={() => setIsModalOpen(true)}
        >
          {t('schools.create')}
        </Button>
      </div>

      <DataTable
        columns={columns}
        data={schools}
        isLoading={isLoading}
        emptyMessage={t('common.noData')}
      />

      <Modal
        isOpen={isModalOpen}
        onClose={() => {
          setIsModalOpen(false);
          setFormData({
            name: '',
            bin: null,
            phone: '',
            admin_iin: '',
            admin_phone: '',
            city_ids: [],
          });
          setErrors({});
        }}
        title={t('schools.createModal.title')}
        size="lg"
        footer={
          <div className="flex justify-end space-x-3">
            <Button onClick={() => setIsModalOpen(false)}>
              {t('schools.createModal.buttons.cancel')}
            </Button>
            <Button type="primary" onClick={handleSubmit} loading={isSubmitting}>
              {t('schools.createModal.buttons.create')}
            </Button>
          </div>
        }
      >
        <FormField label={t('schools.createModal.fields.name')} required error={errors.name}>
          <Input
            value={formData.name}
            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
            placeholder={t('schools.createModal.fields.namePlaceholder')}
          />
        </FormField>

        <FormField label={t('schools.createModal.fields.bin')} error={errors.bin}>
          <Input
            value={formData.bin || ''}
            onChange={(e) =>
              setFormData({ ...formData, bin: e.target.value || null })
            }
            placeholder={t('schools.createModal.fields.binPlaceholder')}
            maxLength={12}
          />
        </FormField>

        <FormField label={t('schools.createModal.fields.phone')} required error={errors.phone}>
          <Input
            value={formData.phone}
            onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
            placeholder={t('schools.createModal.fields.phonePlaceholder')}
          />
        </FormField>

        <FormField
          label={t('schools.createModal.fields.adminIin')}
          required
          error={errors.admin_iin}
        >
          <Input
            value={formData.admin_iin}
            onChange={(e) => setFormData({ ...formData, admin_iin: e.target.value })}
            placeholder={t('schools.createModal.fields.adminIinPlaceholder')}
            maxLength={12}
          />
        </FormField>

        <FormField
          label={t('schools.createModal.fields.adminPhone')}
          required
          error={errors.admin_phone}
        >
          <Input
            value={formData.admin_phone}
            onChange={(e) => setFormData({ ...formData, admin_phone: e.target.value })}
            placeholder={t('schools.createModal.fields.adminPhonePlaceholder')}
          />
        </FormField>

        <FormField label={t('schools.createModal.fields.cities')} required error={errors.city_ids}>
          <Select
            mode="multiple"
            value={formData.city_ids}
            onChange={(value) => setFormData({ ...formData, city_ids: value })}
            placeholder={t('schools.createModal.fields.citiesPlaceholder')}
            options={cities.map((city) => ({
              label: `${city.name_ru} (${city.name_en})`,
              value: city.id,
            }))}
            showSearch
            filterOption={(input, option) =>
              (option?.label ?? '').toLowerCase().includes(input.toLowerCase())
            }
            className="w-full"
            getPopupContainer={(trigger) => {
              const modalContent = trigger.closest('.modal-content');
              return modalContent || document.body;
            }}
            dropdownStyle={{ zIndex: 1051 }}
          />
        </FormField>
      </Modal>
    </div>
  );
}

