import React from 'react';
import { useTranslation } from 'react-i18next';

interface WizardStepHeaderProps {
  currentStep: number;
  totalSteps: number;
  className?: string;
}

export default function WizardStepHeader({
  currentStep,
  totalSteps,
  className = ''
}: WizardStepHeaderProps) {
  const { t } = useTranslation();
  
  // Calculate progress percentage
  const progressPercentage = (currentStep / totalSteps) * 100;
  
  return (
    <div className={`${className}`}>
      {/* Progress text */}
      <div className="flex justify-between items-center mb-2">
        <span className="text-sm font-medium text-primary-700">
          {t('booking.wizard.step', { current: currentStep, total: totalSteps })}
        </span>
        <span className="text-sm text-primary-500">
          {Math.round(progressPercentage)}%
        </span>
      </div>
      
      {/* Progress bar */}
      <div className="h-2 bg-primary-100 rounded-full overflow-hidden">
        <div 
          className="h-full bg-primary-600 rounded-full transition-all duration-300 ease-out"
          style={{ width: `${progressPercentage}%` }}
        ></div>
      </div>
      
      {/* Step indicators */}
      <div className="flex justify-between mt-4">
        {Array.from({ length: totalSteps }).map((_, index) => {
          const stepNumber = index + 1;
          const isActive = stepNumber === currentStep;
          const isCompleted = stepNumber < currentStep;
          
          return (
            <div 
              key={stepNumber}
              className="flex flex-col items-center"
              style={{ width: `${100 / totalSteps}%` }}
            >
              <div 
                className={`
                  flex items-center justify-center w-8 h-8 rounded-full text-sm font-medium
                  ${isActive ? 'bg-primary-600 text-white' : ''}
                  ${isCompleted ? 'bg-primary-600 text-white' : ''}
                  ${!isActive && !isCompleted ? 'bg-primary-100 text-primary-500' : ''}
                `}
              >
                {stepNumber}
              </div>
              <span 
                className={`
                  text-xs mt-1
                  ${isActive ? 'text-primary-700 font-medium' : ''}
                  ${isCompleted ? 'text-primary-600' : ''}
                  ${!isActive && !isCompleted ? 'text-primary-500' : ''}
                `}
              >
                {t(`booking.wizard.steps.${stepNumber}`)}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
