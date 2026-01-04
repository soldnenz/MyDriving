'use client';

import React from 'react';
import { Card, Progress, Space } from 'antd';
import { CalendarOutlined } from '@ant-design/icons';
import { StudentPackage } from '../../_types/package';
import { useTranslation } from 'react-i18next';

interface ProgressCardProps {
  packageData: StudentPackage;
}

export default function ProgressCard({ packageData }: ProgressCardProps) {
  const { t } = useTranslation();
  
  // Calculate progress percentage
  const progressPercent = Math.round((packageData.used / packageData.total) * 100);
  
  // Format date
  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'short' }).format(date);
  };

  return (
    <Card
      style={{ borderRadius: 12 }}
      styles={{ body: { padding: 16 } }}
    >
      <Space orientation="vertical" size="middle" style={{ width: '100%' }}>
        <Space>
          <div style={{
            background: 'linear-gradient(135deg, #3B82F6 0%, #6366F1 100%)',
            padding: 8,
            borderRadius: 8,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}>
            <CalendarOutlined style={{ fontSize: 20, color: '#fff' }} />
          </div>
          <div>
            <h3 style={{ margin: 0, fontSize: 18, fontWeight: 600 }}>
              {t('home.progress.package', { name: packageData.name })}
            </h3>
            <p style={{ margin: 0, fontSize: 14, color: '#6b7280' }}>
              {packageData.used}/{packageData.total} • {t('home.progress.until', { date: formatDate(packageData.validUntil) })}
            </p>
          </div>
        </Space>
        
        <Progress
          percent={progressPercent}
          strokeColor={{
            '0%': '#3B82F6',
            '100%': '#6366F1',
          }}
          showInfo={false}
        />
        
        <div style={{ textAlign: 'right' }}>
          <span style={{ fontSize: 12, color: '#9ca3af' }}>
            {packageData.remaining} {t('home.progress.remaining')}
          </span>
        </div>
      </Space>
    </Card>
  );
}
