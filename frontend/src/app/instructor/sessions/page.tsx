import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Calendar, AlertCircle, Clock, Check, X } from 'lucide-react';
import Toast from '../_components/ui/Toast';
import useToast from '../_hooks/useToast';
import { getInstructorSessions, updateSessionStatus } from '../_lib/api';
import { BookingRow } from '../_types/schedule';

export default function SessionsPage() {
  const { t } = useTranslation();
  const { toast, showSuccessToast, showErrorToast, hideToast } = useToast();
  
  // State
  const [activeTab, setActiveTab] = useState<'upcoming' | 'completed'>('upcoming');
  const [sessions, setSessions] = useState<BookingRow[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [commentDialogOpen, setCommentDialogOpen] = useState(false);
  const [selectedSession, setSelectedSession] = useState<BookingRow | null>(null);
  const [comment, setComment] = useState('');
  
  // Stats
  const [stats, setStats] = useState({
    completed: 0,
    no_show: 0,
    late_cancel: 0
  });
  
  // Load sessions on mount and when tab changes
  React.useEffect(() => {
    const fetchSessions = async () => {
      setIsLoading(true);
      setError(null);
      
      try {
        const status = activeTab === 'upcoming' ? 'upcoming' : 'done';
        const data = await getInstructorSessions({ status });
        setSessions(data);
        
        // Calculate stats if on completed tab
        if (activeTab === 'completed') {
          setStats({
            completed: data.filter(s => s.status === 'done').length,
            no_show: data.filter(s => s.status === 'no_show').length,
            late_cancel: data.filter(s => s.status === 'late_cancel').length
          });
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : t('errors.action'));
      } finally {
        setIsLoading(false);
      }
    };
    
    fetchSessions();
  }, [activeTab, t]);
  
  // Format date
  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('ru-RU', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric'
    });
  };
  
  // Format time
  const formatTime = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleTimeString('ru-RU', {
      hour: '2-digit',
      minute: '2-digit'
    });
  };
  
  // Handle mark as done
  const handleMarkDone = async (session: BookingRow) => {
    try {
      await updateSessionStatus(session.id, 'done');
      showSuccessToast(t('instructor:messages.done'));
      
      // Refresh sessions
      const status = activeTab === 'upcoming' ? 'upcoming' : 'done';
      const data = await getInstructorSessions({ status });
      setSessions(data);
    } catch (err) {
      showErrorToast(t('errors.action'));
    }
  };
  
  // Handle mark as no-show
  const handleMarkNoShow = async (session: BookingRow) => {
    try {
      await updateSessionStatus(session.id, 'no_show');
      showSuccessToast(t('instructor:messages.no_show'));
      
      // Refresh sessions
      const status = activeTab === 'upcoming' ? 'upcoming' : 'done';
      const data = await getInstructorSessions({ status });
      setSessions(data);
    } catch (err) {
      showErrorToast(t('errors.action'));
    }
  };
  
  // Handle add comment dialog
  const handleOpenCommentDialog = (session: BookingRow) => {
    setSelectedSession(session);
    setComment(session.comment || '');
    setCommentDialogOpen(true);
  };
  
  // Handle save comment
  const handleSaveComment = async () => {
    if (!selectedSession) return;
    
    try {
      await updateSessionStatus(selectedSession.id, selectedSession.status, comment);
      showSuccessToast(t('instructor:messages.commentSaved'));
      setCommentDialogOpen(false);
      
      // Refresh sessions
      const status = activeTab === 'upcoming' ? 'upcoming' : 'done';
      const data = await getInstructorSessions({ status });
      setSessions(data);
    } catch (err) {
      showErrorToast(t('errors.action'));
    }
  };
  
  return (
    <div>
      <h2 className="text-xl font-semibold text-primary-900 mb-6">
        {t('instructor:header.sessions')}
      </h2>
      
      {/* Stats section - only on completed tab */}
      {activeTab === 'completed' && (
        <div className="grid grid-cols-3 gap-4 mb-6">
          <div className="bg-white p-4 rounded-lg shadow-sm">
            <div className="text-sm text-primary-600 mb-1">{t('instructor:sessions.stats.completed')}</div>
            <div className="text-2xl font-bold text-primary-900">{stats.completed}</div>
          </div>
          
          <div className="bg-white p-4 rounded-lg shadow-sm">
            <div className="text-sm text-primary-600 mb-1">{t('instructor:sessions.stats.no_show')}</div>
            <div className="text-2xl font-bold text-purple-700">{stats.no_show}</div>
          </div>
          
          <div className="bg-white p-4 rounded-lg shadow-sm">
            <div className="text-sm text-primary-600 mb-1">{t('instructor:sessions.stats.late_cancel')}</div>
            <div className="text-2xl font-bold text-red-700">{stats.late_cancel}</div>
          </div>
        </div>
      )}
      
      {/* Tabs */}
      <div className="flex border-b border-primary-200 mb-6">
        <button
          className={`px-4 py-2 text-sm font-medium ${
            activeTab === 'upcoming'
              ? 'text-primary-800 border-b-2 border-primary-500'
              : 'text-primary-600 hover:text-primary-800'
          }`}
          onClick={() => setActiveTab('upcoming')}
        >
          {t('instructor:sessions.tabs.upcoming')}
        </button>
        
        <button
          className={`px-4 py-2 text-sm font-medium ${
            activeTab === 'completed'
              ? 'text-primary-800 border-b-2 border-primary-500'
              : 'text-primary-600 hover:text-primary-800'
          }`}
          onClick={() => setActiveTab('completed')}
        >
          {t('instructor:sessions.tabs.completed')}
        </button>
      </div>
      
      {/* Content */}
      {error ? (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4 flex items-center">
          <AlertCircle className="h-5 w-5 text-red-500 mr-2" />
          <span className="text-red-700">{error}</span>
          <button 
            onClick={() => {
              // Refresh data
              setActiveTab(activeTab);
            }}
            className="ml-auto text-sm text-red-600 hover:text-red-800 font-medium"
          >
            {t('common.retry')}
          </button>
        </div>
      ) : isLoading ? (
        <div className="space-y-4">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="bg-white rounded-lg shadow-sm p-4 animate-pulse">
              <div className="h-5 bg-primary-100 rounded w-1/4 mb-3"></div>
              <div className="h-4 bg-primary-50 rounded w-1/2"></div>
            </div>
          ))}
        </div>
      ) : sessions.length === 0 ? (
        <div className="bg-white rounded-lg shadow-sm p-6 text-center">
          <Calendar className="h-12 w-12 mx-auto text-primary-200 mb-3" />
          <h3 className="text-lg font-medium text-primary-800 mb-1">
            {activeTab === 'upcoming' 
              ? t('instructor:sessions.emptyState.upcoming')
              : t('instructor:sessions.emptyState.completed')}
          </h3>
        </div>
      ) : (
        <div className="space-y-4">
          {sessions.map(session => (
            <div key={session.id} className="bg-white rounded-lg shadow-sm overflow-hidden border border-primary-50">
              {/* Session header */}
              <div className="p-4">
                <div className="flex justify-between items-start">
                  <div>
                    <h3 className="font-semibold text-primary-900">
                      {formatDate(session.start)} • {formatTime(session.start)} - {formatTime(session.end)}
                    </h3>
                    
                    <div className="mt-1 flex items-center">
                      <span className="font-medium text-primary-800">
                        {session.student.name}
                      </span>
                      
                      {session.gearbox && (
                        <span className="ml-2 px-1.5 py-0.5 text-xs bg-primary-100 text-primary-800 rounded">
                          {session.gearbox}
                        </span>
                      )}
                      
                      {session.packageName && (
                        <span className="ml-2 text-xs text-primary-600">
                          {session.packageName}
                        </span>
                      )}
                    </div>
                    
                    <div className="mt-1 text-sm text-primary-600">
                      {session.location.name}
                    </div>
                  </div>
                  
                  <div className={`px-2 py-1 rounded-md text-xs font-medium status-${session.status}`}>
                    {session.status === 'approved' ? t('status.approved') : 
                     session.status === 'done' ? t('instructor:sessions.status.done') : 
                     session.status === 'no_show' ? t('instructor:sessions.status.no_show') : 
                     session.status === 'late_cancel' ? t('instructor:sessions.status.late_cancel') : 
                     t(`status.${session.status}`)}
                  </div>
                </div>
                
                {/* Comment section if exists */}
                {session.comment && (
                  <div className="mt-3 p-3 bg-primary-50 rounded-md text-sm text-primary-700">
                    {session.comment}
                  </div>
                )}
              </div>
              
              {/* Actions */}
              {activeTab === 'upcoming' && (
                <div className="flex border-t border-primary-50 divide-x divide-primary-50">
                  <button
                    onClick={() => handleMarkDone(session)}
                    className="flex-1 py-2 text-sm font-medium text-emerald-700 hover:bg-emerald-50 flex items-center justify-center"
                  >
                    <Check className="h-4 w-4 mr-1.5" />
                    {t('instructor:sessions.status.done')}
                  </button>
                  
                  <button
                    onClick={() => handleMarkNoShow(session)}
                    className="flex-1 py-2 text-sm font-medium text-purple-700 hover:bg-purple-50 flex items-center justify-center"
                  >
                    <X className="h-4 w-4 mr-1.5" />
                    {t('instructor:sessions.status.no_show')}
                  </button>
                  
                  <button
                    onClick={() => handleOpenCommentDialog(session)}
                    className="flex-1 py-2 text-sm font-medium text-primary-700 hover:bg-primary-50 flex items-center justify-center"
                  >
                    {t('instructor:sessions.addComment')}
                  </button>
                </div>
              )}
              
              {activeTab === 'completed' && (
                <div className="flex border-t border-primary-50">
                  <button
                    onClick={() => handleOpenCommentDialog(session)}
                    className="flex-1 py-2 text-sm font-medium text-primary-700 hover:bg-primary-50 flex items-center justify-center"
                  >
                    {session.comment ? t('instructor:sessions.editComment') : t('instructor:sessions.addComment')}
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
      
      {/* Comment dialog */}
      {commentDialogOpen && selectedSession && (
        <div className="fixed inset-0 bg-black bg-opacity-25 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-md overflow-hidden">
            <div className="flex justify-between items-center p-4 border-b border-primary-100">
              <h3 className="font-semibold text-primary-900">
                {t('instructor:sessions.addComment')}
              </h3>
              <button 
                onClick={() => setCommentDialogOpen(false)}
                className="text-primary-500 hover:text-primary-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            
            <div className="p-4">
              <textarea
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                className="w-full rounded-md border-primary-300 focus:border-primary-500 focus:ring-primary-500"
                rows={4}
                placeholder={t('instructor:sessions.commentPlaceholder')}
              />
            </div>
            
            <div className="flex justify-end gap-2 p-4 border-t border-primary-100">
              <button
                onClick={() => setCommentDialogOpen(false)}
                className="px-4 py-2 text-sm font-medium text-primary-700 bg-primary-50 hover:bg-primary-100 rounded-md"
              >
                {t('common.cancel')}
              </button>
              <button
                onClick={handleSaveComment}
                className="px-4 py-2 text-sm font-medium text-white bg-primary-600 hover:bg-primary-700 rounded-md"
              >
                {t('common.save')}
              </button>
            </div>
          </div>
        </div>
      )}
      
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
