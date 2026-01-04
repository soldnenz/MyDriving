'use client';

import React from 'react';
import { Tag } from 'antd';
import { ClockCircleOutlined, CheckCircleOutlined, CloseCircleOutlined } from '@ant-design/icons';
import { BookingStatus } from '../../_types/booking';
import { useTranslation } from 'react-i18next';

interface StatusChipProps {
  status: BookingStatus;
  className?: string;
}

export default function StatusChip({ status, className = '' }: StatusChipProps) {
  const { t } = useTranslation();
  
  // Define styles and icons based on status
  const config: Record<BookingStatus, { color: 'orange' | 'green' | 'red' | 'blue' | 'default'; icon: React.ReactNode }> = {
    pending: {
      color: 'orange',
      icon: <ClockCircleOutlined />,
    },
    confirmed: {
      color: 'green',
      icon: <CheckCircleOutlined />,
    },
    reschedule_requested: {
      color: 'blue',
      icon: <ClockCircleOutlined />,
    },
    reschedule_pending: {
      color: 'orange',
      icon: <ClockCircleOutlined />,
    },
    completed: {
      color: 'green',
      icon: <CheckCircleOutlined />,
    },
    cancelled: {
      color: 'red',
      icon: <CloseCircleOutlined />,
    },
    no_show: {
      color: 'red',
      icon: <CloseCircleOutlined />,
    },
    late_cancel: {
      color: 'red',
      icon: <CloseCircleOutlined />,
    },
    expired: {
      color: 'default',
      icon: <CloseCircleOutlined />,
    },
  };

  const { color, icon } = config[status] || { color: 'default' as const, icon: null };

  return (
    <Tag color={color} icon={icon} className={className}>
      {t(`booking.status.${status}`)}
    </Tag>
  );
}
