import { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Plus } from 'lucide-react';
import { Button, Input, Select, message } from 'antd';
import {
  createLocation,
  CreateLocationRequest,
} from '../../../lib/api/systemAdmin';
import { getLocations, Location } from '../../../lib/api/public';
import { getCities, City } from '../../../lib/api/public';
import DataTable from '../_components/ui/DataTable';
import Modal from '../_components/ui/Modal';
import FormField from '../_components/ui/FormField';
import { format } from 'date-fns';

export default function LocationsPage() {
  const { t } = useTranslation('systemAdmin');
  const [locations, setLocations] = useState<Location[]>([]);
  const [cities, setCities] = useState<City[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [formData, setFormData] = useState<CreateLocationRequest>({
    name: '',
    address: '',
    city_id: '',
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      setIsLoading(true);
      const [locationsRes, citiesRes] = await Promise.all([
        getLocations(),
        getCities(),
      ]);

      if (locationsRes.success) {
        setLocations(locationsRes.data);
      }
      if (citiesRes.success) {
        setCities(citiesRes.data);
      }
    } catch (error) {
      console.error('Error loading data:', error);
      message.error(t('locations.createModal.error'));
    } finally {
      setIsLoading(false);
    }
  };

  const handleSubmit = async () => {
    const newErrors: Record<string, string> = {};
    if (!formData.name.trim()) {
      newErrors.name = 'Обязательное поле';
    }
    if (!formData.address.trim()) {
      newErrors.address = 'Обязательное поле';
    }
    if (!formData.city_id) {
      newErrors.city_id = 'Обязательное поле';
    }

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    try {
      setIsSubmitting(true);
      const response = await createLocation(formData);
      if (response.success) {
        message.success(t('locations.createModal.success'));
        setIsModalOpen(false);
        setFormData({
          name: '',
          address: '',
          city_id: '',
        });
        setErrors({});
        loadData();
      }
    } catch (error: any) {
      message.error(error.message || t('locations.createModal.error'));
    } finally {
      setIsSubmitting(false);
    }
  };

  const columns = [
    {
      key: 'name',
      title: t('locations.table.name'),
      render: (location: Location) => (
        <span className="font-medium text-primary-900">{location.name}</span>
      ),
    },
    {
      key: 'address',
      title: t('locations.table.address'),
      render: (location: Location) => location.address,
    },
    {
      key: 'city_id',
      title: t('locations.table.city'),
      render: (location: Location) => {
        const city = cities.find((c) => c.id === location.city_id);
        return city ? `${city.name_ru} (${city.name_en})` : '-';
      },
    },
    {
      key: 'created_at',
      title: t('locations.table.createdAt'),
      render: (location: Location) => format(new Date(location.created_at), 'dd.MM.yyyy'),
    },
  ];

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-primary-900">{t('locations.title')}</h1>
        <Button
          type="primary"
          icon={<Plus className="h-4 w-4" />}
          onClick={() => setIsModalOpen(true)}
        >
          {t('locations.create')}
        </Button>
      </div>

      <DataTable
        columns={columns}
        data={locations}
        isLoading={isLoading}
        emptyMessage={t('common.noData')}
      />

      <Modal
        isOpen={isModalOpen}
        onClose={() => {
          setIsModalOpen(false);
          setFormData({
            name: '',
            address: '',
            city_id: null,
          });
          setErrors({});
        }}
        title={t('locations.createModal.title')}
        footer={
          <div className="flex justify-end space-x-3">
            <Button onClick={() => setIsModalOpen(false)}>
              {t('locations.createModal.buttons.cancel')}
            </Button>
            <Button type="primary" onClick={handleSubmit} loading={isSubmitting}>
              {t('locations.createModal.buttons.create')}
            </Button>
          </div>
        }
      >
        <FormField label={t('locations.createModal.fields.name')} required error={errors.name}>
          <Input
            value={formData.name}
            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
            placeholder={t('locations.createModal.fields.namePlaceholder')}
          />
        </FormField>

        <FormField
          label={t('locations.createModal.fields.address')}
          required
          error={errors.address}
        >
          <Input
            value={formData.address}
            onChange={(e) => setFormData({ ...formData, address: e.target.value })}
            placeholder={t('locations.createModal.fields.addressPlaceholder')}
          />
        </FormField>

        <FormField label={t('locations.createModal.fields.city')} required error={errors.city_id}>
          <Select
            value={formData.city_id || undefined}
            onChange={(value) => setFormData({ ...formData, city_id: value || '' })}
            placeholder={t('locations.createModal.fields.cityPlaceholder')}
            options={cities.map((city) => ({
              label: `${city.name_ru} (${city.name_en})`,
              value: city.id,
            }))}
            showSearch
            filterOption={(input, option) =>
              (option?.label ?? '').toLowerCase().includes(input.toLowerCase())
            }
            className="w-full"
            getPopupContainer={(trigger) => trigger.parentElement || document.body}
          />
        </FormField>
      </Modal>
    </div>
  );
}

