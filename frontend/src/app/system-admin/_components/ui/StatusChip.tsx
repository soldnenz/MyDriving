import React from 'react';

interface StatusChipProps {
  status: 'active' | 'inactive' | 'pending' | 'approved' | 'rejected';
  label?: string;
}

export default function StatusChip({ status, label }: StatusChipProps) {
  const getStatusStyles = () => {
    switch (status) {
      case 'active':
      case 'approved':
        return 'bg-green-100 text-green-800';
      case 'inactive':
      case 'rejected':
        return 'bg-red-100 text-red-800';
      case 'pending':
        return 'bg-yellow-100 text-yellow-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getStatusStyles()}`}
    >
      {label || status}
    </span>
  );
}

