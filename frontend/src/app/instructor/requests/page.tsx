import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { AlertCircle } from 'lucide-react';
import RequestFilters from '../_components/ui/RequestFilters';
import RequestsTable from '../_components/ui/RequestsTable';
import Toast from '../_components/ui/Toast';
import CancelReasonDialog from '../_components/ui/CancelReasonDialog';
import useToast from '../_hooks/useToast';
import useRequests from '../_hooks/useRequests';
import { RequestRow } from '../_types/request';
import { useApp } from '../_lib/context';

export default function RequestsPage() {
  const { t } = useTranslation();
  const { user } = useApp();
  const { toast, showSuccessToast, showErrorToast, hideToast } = useToast();
  
  // Filters state
  const [filters, setFilters] = useState({
    dateFrom: '',
    dateTo: '',
    status: 'pending',
    type: '',
    locationId: ''
  });
  
  // Get requests data using our custom hook
  const { 
    requests, 
    isLoading, 
    error, 
    approveRequest: apiApproveRequest,
    rejectRequest: apiRejectRequest,
    proposeAlternatives: apiProposeAlternatives,
    refreshRequests
  } = useRequests(filters);
  
  // Dialog states
  const [selectedRequest, setSelectedRequest] = useState<RequestRow | null>(null);
  const [showRejectDialog, setShowRejectDialog] = useState(false);
  
  // Handle filter changes
  const handleFilterChange = (newFilters: any) => {
    setFilters(prev => ({ ...prev, ...newFilters }));
  };
  
  // Clear filters
  const handleClearFilters = () => {
    setFilters({
      dateFrom: '',
      dateTo: '',
      status: 'pending',
      type: '',
      locationId: ''
    });
  };
  
  // Handle request actions
  const handleApprove = async (request: RequestRow) => {
    try {
      const success = await apiApproveRequest(request);
      
      if (success) {
        showSuccessToast(t('instructor:messages.approve'));
      } else {
        showErrorToast(t('errors.action'));
      }
    } catch (err) {
      showErrorToast(t('errors.action'));
    }
  };
  
  const handleReject = async (request: RequestRow) => {
    setSelectedRequest(request);
    setShowRejectDialog(true);
  };
  
  const handleConfirmReject = async (reason: string, comment?: string) => {
    if (!selectedRequest) return;
    
    try {
      const success = await apiRejectRequest(selectedRequest, reason, comment);
      
      if (success) {
        showSuccessToast(t('instructor:messages.reject'));
      } else {
        showErrorToast(t('errors.action'));
      }
    } catch (err) {
      showErrorToast(t('errors.action'));
    } finally {
      setShowRejectDialog(false);
      setSelectedRequest(null);
    }
  };
  
  const handleProposeAlternative = (request: RequestRow) => {
    // In a real app, this would open a modal to select alternative slots
    console.log('Propose alternative for:', request);
    
    // For demo purposes, just show a success message
    showSuccessToast(t('instructor:messages.propose'));
  };
  
  const handleBulkApprove = (request: RequestRow) => {
    // In a real app, this would open a modal to select which dates to approve
    if (!request.isSeries) return;
    
    console.log('Bulk approve series:', request);
    
    // For demo purposes, just show a success message
    showSuccessToast(t('instructor:messages.approve'));
  };
  
  return (
    <div className="space-y-6">
      <h2 className="text-xl font-semibold text-primary-900 mb-4">
        {t('instructor:header.requests')}
      </h2>
      
      {/* Filters */}
      <RequestFilters 
        filters={filters}
        locations={user?.locations || []}
        onFilterChange={handleFilterChange}
        onClearFilters={handleClearFilters}
      />
      
      {/* Content */}
      {error ? (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4 flex items-center">
          <AlertCircle className="h-5 w-5 text-red-500 mr-2" />
          <span className="text-red-700">{error}</span>
          <button 
            onClick={() => refreshRequests()}
            className="ml-auto text-sm text-red-600 hover:text-red-800 font-medium"
          >
            {t('common.retry')}
          </button>
        </div>
      ) : (
        <RequestsTable 
          requests={requests}
          onApprove={handleApprove}
          onReject={handleReject}
          onProposeAlternative={handleProposeAlternative}
          onBulkApprove={handleBulkApprove}
          isLoading={isLoading}
        />
      )}
      
      {/* Reject dialog */}
      <CancelReasonDialog 
        isOpen={showRejectDialog}
        onClose={() => setShowRejectDialog(false)}
        onConfirm={handleConfirmReject}
        title="Укажите причину отказа"
      />
      
      {/* Toast notification */}
      <Toast 
        message={toast.message}
        type={toast.type}
        isVisible={toast.isVisible}
        onClose={hideToast}
      />
    </div>
  );
}
