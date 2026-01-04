'use client';

import React, { useState } from 'react';
import { Card, Space, Button, Tag, Typography } from 'antd';
import { EnvironmentOutlined } from '@ant-design/icons';
import { Booking } from '../../_types/booking';
import StatusChip from './StatusChip';
import { useTranslation } from 'react-i18next';
import RescheduleModal from './RescheduleModal';
import CancelDialog from './CancelDialog';

const { Text, Paragraph } = Typography;

interface UpcomingCardProps {
  booking: Booking;
  onCancel: (bookingId: string) => Promise<void>;
  onReschedule: (bookingId: string, date: string, time: string) => Promise<void>;
}

export default function UpcomingCard({ booking, onCancel, onReschedule }: UpcomingCardProps) {
  const { t } = useTranslation();
  const [isRescheduleOpen, setIsRescheduleOpen] = useState(false);
  const [isCancelOpen, setIsCancelOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  
  // Format date
  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    
    // Get day of week
    const dayOfWeek = new Intl.DateTimeFormat('ru-RU', { weekday: 'short' }).format(date);
    
    // Get day and month
    const dayMonth = new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'short' }).format(date);
    
    return `${dayOfWeek}, ${dayMonth}`;
  };
  
  // Check if cancellation is allowed (24h before)
  const isCancellable = () => {
    const bookingTime = new Date(`${booking.date}T${booking.time}`);
    const now = new Date();
    const diffMs = bookingTime.getTime() - now.getTime();
    const diffHours = diffMs / (1000 * 60 * 60);
    
    return diffHours >= 24;
  };
  
  // Handle cancel
  const handleCancel = async () => {
    setIsLoading(true);
    try {
      await onCancel(booking.id);
      setIsCancelOpen(false);
    } catch (error) {
      console.error('Failed to cancel booking:', error);
    } finally {
      setIsLoading(false);
    }
  };
  
  // Handle reschedule
  const handleReschedule = async (date: string, time: string) => {
    setIsLoading(true);
    try {
      await onReschedule(booking.id, date, time);
      setIsRescheduleOpen(false);
    } catch (error) {
      console.error('Failed to reschedule booking:', error);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <>
      <Card
        style={{ borderRadius: 12 }}
        styles={{ body: { padding: 16 } }}
        actions={
          booking.status !== 'cancelled' ? [
            <Space key="actions" style={{ padding: '12px 16px', justifyContent: 'flex-end', width: '100%' }}>
              <Button
                onClick={() => setIsRescheduleOpen(true)}
                disabled={!isCancellable() || isLoading}
              >
                {t('home.upcoming.reschedule')}
              </Button>
              <Button
                danger
                onClick={() => setIsCancelOpen(true)}
                disabled={!isCancellable() || isLoading}
              >
                {t('home.upcoming.cancel')}
              </Button>
            </Space>
          ] : undefined
        }
      >
        <Space orientation="vertical" size="middle" style={{ width: '100%' }}>
          <Space size="large" style={{ width: '100%' }}>
            {/* Date badge */}
            <div style={{
              width: 56,
              height: 56,
              backgroundColor: '#f3f4f6',
              borderRadius: 8,
              border: '1px solid #e5e7eb',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
            }}>
              <Text strong style={{ fontSize: 18 }}>
                {booking.date.split('-')[2]}
              </Text>
              <Text style={{ fontSize: 12, color: '#6b7280' }}>
                {new Date(booking.date).toLocaleDateString('ru-RU', { month: 'short' })}
              </Text>
            </div>
            
            {/* Main info */}
            <div style={{ flex: 1 }}>
              <Text strong style={{ fontSize: 18, display: 'block', marginBottom: 4 }}>
                {formatDate(booking.date)} • {booking.time}–11:00
              </Text>
              <Paragraph style={{ margin: 0, color: '#6b7280' }}>
                {booking.instructorName} • {booking.gearbox === 'AT' ? t('common.gearbox.automatic') : t('common.gearbox.manual')}
              </Paragraph>
              {booking.address && (
                <Space style={{ marginTop: 4 }}>
                  <EnvironmentOutlined style={{ color: '#9ca3af' }} />
                  <Text type="secondary" style={{ fontSize: 14 }}>
                    {booking.address}
                  </Text>
                </Space>
              )}
            </div>
            
            {/* Status and price */}
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 8 }}>
              <StatusChip status={booking.status} />
              <Text strong style={{ whiteSpace: 'nowrap' }}>
                {booking.price 
                  ? `${booking.price} ₸` 
                  : t('home.upcoming.includedInPackage')}
              </Text>
            </div>
          </Space>

          {booking.status !== 'cancelled' && (
            <div style={{ 
              padding: '8px 12px', 
              backgroundColor: '#fef2f2', 
              borderRadius: 6,
              marginTop: 8,
            }}>
              <Text type="danger" style={{ fontSize: 12 }}>
                {t('home.upcoming.cancelPolicy')}
              </Text>
            </div>
          )}
        </Space>
      </Card>
      
      {/* Modals */}
      <RescheduleModal
        isOpen={isRescheduleOpen}
        onClose={() => setIsRescheduleOpen(false)}
        onConfirm={handleReschedule}
        booking={booking}
        isLoading={isLoading}
      />
      
      <CancelDialog
        isOpen={isCancelOpen}
        onClose={() => setIsCancelOpen(false)}
        onConfirm={handleCancel}
        disabled={!isCancellable() || isLoading}
        isLoading={isLoading}
      />
    </>
  );
}
