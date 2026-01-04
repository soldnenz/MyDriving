import { useState, useEffect, useCallback } from 'react';
import { getInstructorRequests, approveRequest, rejectRequest, proposeAlternatives } from '../_lib/api';
import { RequestRow } from '../_types/request';
import { useTranslation } from 'react-i18next';

interface UseRequestsParams {
  status?: string;
  dateFrom?: string;
  dateTo?: string;
  type?: string;
  locationId?: string;
}

interface UseRequestsReturn {
  requests: RequestRow[];
  isLoading: boolean;
  error: string | null;
  approveRequest: (request: RequestRow) => Promise<boolean>;
  rejectRequest: (request: RequestRow, reason: string, comment?: string) => Promise<boolean>;
  proposeAlternatives: (request: RequestRow, alternatives: {date: string; time: string}[]) => Promise<boolean>;
  refreshRequests: () => Promise<void>;
}

export default function useRequests({
  status,
  dateFrom,
  dateTo,
  type,
  locationId
}: UseRequestsParams = {}): UseRequestsReturn {
  const { t } = useTranslation();
  const [requests, setRequests] = useState<RequestRow[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  // Function to fetch requests
  const fetchRequests = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    
    try {
      const response = await getInstructorRequests({
        status,
        date_from: dateFrom,
        date_to: dateTo,
        type,
        location_id: locationId
      });
      
      setRequests(response);
    } catch (err) {
      setError(err instanceof Error ? err.message : t('errors.action'));
    } finally {
      setIsLoading(false);
    }
  }, [status, dateFrom, dateTo, type, locationId, t]);
  
  // Initial fetch
  useEffect(() => {
    fetchRequests();
  }, [fetchRequests]);
  
  // Function to approve a request
  const handleApproveRequest = async (request: RequestRow) => {
    try {
      await approveRequest(request.id);
      await fetchRequests();
      return true;
    } catch (err) {
      setError(err instanceof Error ? err.message : t('errors.action'));
      return false;
    }
  };
  
  // Function to reject a request
  const handleRejectRequest = async (request: RequestRow, reason: string, comment?: string) => {
    try {
      await rejectRequest(request.id, reason, comment);
      await fetchRequests();
      return true;
    } catch (err) {
      setError(err instanceof Error ? err.message : t('errors.action'));
      return false;
    }
  };
  
  // Function to propose alternative times
  const handleProposeAlternatives = async (request: RequestRow, alternatives: {date: string; time: string}[]) => {
    try {
      await proposeAlternatives(request.id, alternatives);
      await fetchRequests();
      return true;
    } catch (err) {
      setError(err instanceof Error ? err.message : t('errors.action'));
      return false;
    }
  };
  
  return {
    requests,
    isLoading,
    error,
    approveRequest: handleApproveRequest,
    rejectRequest: handleRejectRequest,
    proposeAlternatives: handleProposeAlternatives,
    refreshRequests: fetchRequests
  };
}
