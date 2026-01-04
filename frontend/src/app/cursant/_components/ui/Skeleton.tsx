'use client';

import React from 'react';

interface SkeletonProps {
  className?: string;
  height?: string | number;
  width?: string | number;
  borderRadius?: string;
  animated?: boolean;
}

export default function Skeleton({
  className = '',
  height,
  width,
  borderRadius = '0.375rem',
  animated = true,
}: SkeletonProps) {
  return (
    <div
      className={`bg-gray-200 ${animated ? 'animate-pulse' : ''} ${className}`}
      style={{
        height,
        width,
        borderRadius,
      }}
    ></div>
  );
}

interface SkeletonTextProps {
  lines?: number;
  width?: string | number;
  className?: string;
}

export function SkeletonText({
  lines = 3,
  width = '100%',
  className = '',
}: SkeletonTextProps) {
  return (
    <div className={`space-y-2 ${className}`}>
      {Array.from({ length: lines }).map((_, i) => (
        <Skeleton
          key={i}
          height="1rem"
          width={i === lines - 1 && typeof width === 'string' ? '80%' : width}
        />
      ))}
    </div>
  );
}

interface BookingSkeletonProps {
  className?: string;
}

export function BookingCardSkeleton({ className = '' }: BookingSkeletonProps) {
  return (
    <div className={`bg-white p-4 rounded-lg border border-primary-100 ${className}`}>
      <div className="flex items-center">
        <Skeleton className="mr-4" width={56} height={56} />
        <div className="flex-1">
          <SkeletonText lines={2} />
        </div>
        <div>
          <Skeleton width={80} height={24} className="mb-2" />
          <Skeleton width={60} height={20} />
        </div>
      </div>
    </div>
  );
}
