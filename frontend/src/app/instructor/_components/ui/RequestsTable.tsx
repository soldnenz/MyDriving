import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Clock, Phone, Calendar, Check, X, MessageCircle } from 'lucide-react';
import { RequestRow } from '../../_types/request';
import { format } from 'date-fns/format';

interface RequestsTableProps {
  requests: RequestRow[];
  onApprove: (request: RequestRow) => void;
  onReject: (request: RequestRow) => void;
  onProposeAlternative: (request: RequestRow) => void;
  onBulkApprove?: (request: RequestRow) => void;
  isLoading?: boolean;
}

export default function RequestsTable({
  requests,
  onApprove,
  onReject,
  onProposeAlternative,
  onBulkApprove,
  isLoading = false
}: RequestsTableProps) {
  const { t } = useTranslation();
  const [selectedRows, setSelectedRows] = useState<string[]>([]);
  
  // Sort by deadline (closest first)
  const sortedRequests = [...requests].sort((a, b) => {
    return new Date(a.responseDeadline).getTime() - new Date(b.responseDeadline).getTime();
  });

  const handleSelectRow = (id: string) => {
    if (selectedRows.includes(id)) {
      setSelectedRows(selectedRows.filter(rowId => rowId !== id));
    } else {
      setSelectedRows([...selectedRows, id]);
    }
  };

  const handleSelectAll = () => {
    if (selectedRows.length === requests.length) {
      setSelectedRows([]);
    } else {
      setSelectedRows(requests.map(r => r.id));
    }
  };

  // Format date for display
  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return format(date, 'dd.MM.yyyy');
  };

  // Format time for display
  const formatTime = (timeString: string) => {
    return format(new Date(timeString), 'HH:mm');
  };

  // Calculate time left until deadline
  const getTimeUntilDeadline = (deadline: string) => {
    const now = new Date();
    const deadlineDate = new Date(deadline);
    const diffMs = deadlineDate.getTime() - now.getTime();
    
    if (diffMs <= 0) {
      return {
        text: t('instructor:requests.table.deadline'),
        color: 'text-red-600',
        isUrgent: true
      };
    }
    
    const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
    
    if (diffHours < 2) {
      // Less than 2 hours
      const diffMinutes = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60));
      return {
        text: `${diffHours}ч ${diffMinutes}м`,
        color: 'text-red-600',
        isUrgent: true
      };
    } else if (diffHours < 12) {
      // Less than 12 hours
      return {
        text: `${diffHours} ч`,
        color: 'text-amber-600',
        isUrgent: false
      };
    } else {
      // More than 12 hours
      const diffDays = Math.floor(diffHours / 24);
      const remainingHours = diffHours % 24;
      
      return {
        text: diffDays > 0 ? `${diffDays}д ${remainingHours}ч` : `${diffHours} ч`,
        color: 'text-primary-600',
        isUrgent: false
      };
    }
  };

  // Loading state
  if (isLoading) {
    return (
      <div className="overflow-hidden rounded-lg shadow-sm border border-primary-100">
        <div className="animate-pulse">
          <div className="h-10 bg-primary-50"></div>
          {[...Array(5)].map((_, i) => (
            <div key={i} className="p-4 border-t border-primary-100">
              <div className="flex justify-between">
                <div className="w-3/4 space-y-2">
                  <div className="h-4 bg-primary-100 rounded-full w-1/4"></div>
                  <div className="h-4 bg-primary-100 rounded-full w-1/2"></div>
                </div>
                <div className="h-8 bg-primary-100 rounded-full w-1/6"></div>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  // Empty state
  if (sortedRequests.length === 0) {
    return (
      <div className="bg-white rounded-lg shadow-sm p-6 text-center">
        <Calendar className="h-12 w-12 mx-auto text-primary-200 mb-3" />
        <h3 className="text-lg font-medium text-primary-800 mb-1">
          Нет ожидающих заявок
        </h3>
        <p className="text-sm text-primary-600">
          Все заявки обработаны
        </p>
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-lg shadow-sm border border-primary-100">
      {/* Bulk actions */}
      {selectedRows.length > 0 && (
        <div className="bg-primary-50 p-2 flex items-center justify-between">
          <span className="text-sm text-primary-700 font-medium pl-2">
            Выбрано: {selectedRows.length}
          </span>
          <div className="space-x-2">
            <button
              onClick={() => onBulkApprove && onBulkApprove(requests.find(r => r.id === selectedRows[0])!)}
              className="px-3 py-1 bg-emerald-500 text-white text-sm rounded-md hover:bg-emerald-600"
            >
              {t('instructor:requests.actions.bulkApprove')}
            </button>
            <button
              onClick={() => {
                selectedRows.forEach(id => {
                  const request = requests.find(r => r.id === id);
                  if (request) onReject(request);
                });
                setSelectedRows([]);
              }}
              className="px-3 py-1 bg-red-500 text-white text-sm rounded-md hover:bg-red-600"
            >
              {t('instructor:requests.actions.bulkReject')}
            </button>
          </div>
        </div>
      )}
      
      {/* Table header */}
      <div className="bg-primary-50 text-primary-800 text-sm font-medium">
        <div className="grid grid-cols-12 gap-2 px-4 py-3">
          <div className="col-span-1">
            <input
              type="checkbox"
              checked={selectedRows.length === requests.length}
              onChange={handleSelectAll}
              className="w-4 h-4 rounded text-primary-600 border-gray-300 focus:ring-primary-500"
            />
          </div>
          <div className="col-span-2">{t('instructor:requests.table.date')}</div>
          <div className="col-span-3">{t('instructor:requests.table.student')}</div>
          <div className="col-span-2">{t('instructor:requests.table.type')}</div>
          <div className="col-span-2">{t('instructor:requests.table.location')}</div>
          <div className="col-span-2">{t('instructor:requests.table.deadline')}</div>
        </div>
      </div>

      {/* Table rows */}
      {sortedRequests.map((request) => {
        const deadline = getTimeUntilDeadline(request.responseDeadline);
        
        return (
          <div 
            key={request.id}
            className="border-t border-primary-100 hover:bg-primary-50"
          >
            <div className="grid grid-cols-12 gap-2 px-4 py-3 items-center">
              <div className="col-span-1">
                <input
                  type="checkbox"
                  checked={selectedRows.includes(request.id)}
                  onChange={() => handleSelectRow(request.id)}
                  className="w-4 h-4 rounded text-primary-600 border-gray-300 focus:ring-primary-500"
                />
              </div>
              
              <div className="col-span-2">
                <div className="font-medium text-primary-900">
                  {formatDate(request.start)}
                </div>
                <div className="text-sm text-primary-600">
                  {formatTime(request.start)} - {formatTime(request.end)}
                </div>
              </div>
              
              <div className="col-span-3">
                <div className="font-medium text-primary-900">
                  {request.student.name}
                </div>
                {request.student.phone && (
                  <div className="text-sm text-primary-600 flex items-center">
                    <Phone className="w-3 h-3 mr-1" />
                    {request.student.phone}
                  </div>
                )}
              </div>
              
              <div className="col-span-2">
                <div className="flex items-center">
                  <span className="px-1.5 py-0.5 text-xs bg-primary-100 text-primary-800 rounded">
                    {request.gearbox}
                  </span>
                  <span className="ml-2 text-sm text-primary-600">
                    {request.type === 'package' ? request.packageName : t('booking.packages.singleTitle')}
                  </span>
                </div>
                
                {request.isSeries && (
                  <div className="text-xs mt-1 text-primary-600">
                    Серия: {request.seriesDates?.length} занятий
                  </div>
                )}
              </div>
              
              <div className="col-span-2 text-sm text-primary-600">
                {request.location.name}
              </div>
              
              <div className="col-span-2">
                <div className={`flex items-center font-medium ${deadline.color}`}>
                  <Clock className="w-3 h-3 mr-1" />
                  {deadline.text}
                </div>
              </div>
            </div>
            
            {/* Action buttons */}
            <div className="grid grid-cols-3 divide-x divide-primary-100 border-t border-primary-100">
              <button
                onClick={() => onApprove(request)}
                className="py-2 text-sm font-medium text-emerald-700 hover:bg-emerald-50 flex items-center justify-center"
              >
                <Check className="w-4 h-4 mr-1.5" />
                {t('instructor:today.accept')}
              </button>
              
              <button
                onClick={() => onReject(request)}
                className="py-2 text-sm font-medium text-red-700 hover:bg-red-50 flex items-center justify-center"
              >
                <X className="w-4 h-4 mr-1.5" />
                {t('instructor:today.reject')}
              </button>
              
              <button
                onClick={() => onProposeAlternative(request)}
                className="py-2 text-sm font-medium text-primary-700 hover:bg-primary-50 flex items-center justify-center"
              >
                <MessageCircle className="w-4 h-4 mr-1.5" />
                {t('instructor:today.proposeTime')}
              </button>
            </div>
          </div>
        );
      })}
    </div>
  );
}
