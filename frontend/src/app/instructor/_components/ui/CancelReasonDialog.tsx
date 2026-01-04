import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { X } from 'lucide-react';

interface CancelReasonDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: (reason: string, comment?: string) => void;
  title?: string;
}

type ReasonOption = {
  id: string;
  label: string;
};

export default function CancelReasonDialog({
  isOpen,
  onClose,
  onConfirm,
  title
}: CancelReasonDialogProps) {
  const { t } = useTranslation('instructor');
  const [reason, setReason] = useState<string>('');
  const [comment, setComment] = useState<string>('');
  
  const defaultTitle = t('requests.cancelReason.title');
  const dialogTitle = title || defaultTitle;
  
  const reasonOptions: ReasonOption[] = [
    { id: 'busy', label: t('requests.cancelReason.reasons.busy') },
    { id: 'student-request', label: t('requests.cancelReason.reasons.studentRequest') },
    { id: 'other', label: t('requests.cancelReason.reasons.other') }
  ];
  
  const handleConfirm = () => {
    onConfirm(reason, reason === 'other' ? comment : undefined);
    resetForm();
  };
  
  const handleClose = () => {
    resetForm();
    onClose();
  };
  
  const resetForm = () => {
    setReason('');
    setComment('');
  };
  
  if (!isOpen) return null;
  
  const isSubmitDisabled = !reason || (reason === 'other' && !comment);
  
  return (
    <div className="fixed inset-0 bg-black bg-opacity-25 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl shadow-xl w-full max-w-md overflow-hidden">
        {/* Header */}
        <div className="flex justify-between items-center p-4 border-b border-primary-100">
          <h3 className="font-semibold text-primary-900">
            {dialogTitle}
          </h3>
          <button 
            onClick={handleClose}
            className="text-primary-500 hover:text-primary-700"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        
        {/* Content */}
        <div className="p-4">
          <div className="space-y-3">
            {reasonOptions.map(option => (
              <label 
                key={option.id} 
                className="flex items-center space-x-2 cursor-pointer"
              >
                <input
                  type="radio"
                  name="reason"
                  value={option.id}
                  checked={reason === option.id}
                  onChange={() => setReason(option.id)}
                  className="text-primary-600 focus:ring-primary-500"
                />
                <span className="text-primary-800">{option.label}</span>
              </label>
            ))}
          </div>
          
          {reason === 'other' && (
            <div className="mt-4">
              <label htmlFor="comment" className="block text-sm font-medium text-primary-700 mb-1">
                {t('requests.cancelReason.comment')}
              </label>
              <textarea
                id="comment"
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                rows={3}
                className="w-full rounded-md border-primary-200 text-sm focus:border-primary-400 focus:ring focus:ring-primary-400 focus:ring-opacity-50"
                placeholder={t('requests.cancelReason.placeholder')}
              />
              {comment.length === 0 && (
                <p className="mt-1 text-xs text-red-500">
                  {t('requests.actions.reasonRequired')}
                </p>
              )}
            </div>
          )}
        </div>
        
        {/* Footer */}
        <div className="flex justify-end gap-2 p-4 border-t border-primary-100">
          <button
            onClick={handleClose}
            className="px-4 py-2 text-sm font-medium text-primary-700 bg-primary-50 hover:bg-primary-100 rounded-md"
          >
            {t('common.cancel')}
          </button>
          <button
            onClick={handleConfirm}
            disabled={isSubmitDisabled}
            className={`px-4 py-2 text-sm font-medium text-white rounded-md ${
              isSubmitDisabled 
                ? 'bg-primary-300 cursor-not-allowed' 
                : 'bg-primary-600 hover:bg-primary-700'
            }`}
          >
            {t('common.confirm')}
          </button>
        </div>
      </div>
    </div>
  );
}
