import React, { useState, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { format } from 'date-fns/format';
import { addDays } from 'date-fns/addDays';
import { startOfWeek } from 'date-fns/startOfWeek';
import { endOfWeek } from 'date-fns/endOfWeek';
import { eachDayOfInterval } from 'date-fns/eachDayOfInterval';
import { isToday } from 'date-fns/isToday';
import { ru } from 'date-fns/locale';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { BookingRow, Block } from '../../_types/schedule';

interface ScheduleCalendarProps {
  bookings: BookingRow[];
  blocks: Block[];
  onClickSlot: (date: string, hour: number) => void;
  onMoveBooking: (booking: BookingRow, date: string, hour: number) => void;
  onBlockSelect: (startDate: string, startHour: number, endDate: string, endHour: number) => void;
}

interface CalendarSlot {
  date: string;
  hour: number;
  booking?: BookingRow;
  block?: Block;
}

export default function ScheduleCalendar({
  bookings,
  blocks,
  onClickSlot,
  onMoveBooking,
  onBlockSelect
}: ScheduleCalendarProps) {
  const { t } = useTranslation();
  
  // State for current view
  const [currentDate, setCurrentDate] = useState<Date>(new Date());
  const [viewMode, setViewMode] = useState<'week' | 'month'>('week');
  
  // State for drag and drop
  const [draggingBooking, setDraggingBooking] = useState<BookingRow | null>(null);
  const [dragOverSlot, setDragOverSlot] = useState<{date: string, hour: number} | null>(null);
  
  // State for block selection
  const [blockSelecting, setBlockSelecting] = useState<boolean>(false);
  const [blockStart, setBlockStart] = useState<{date: string, hour: number} | null>(null);
  const [blockEnd, setBlockEnd] = useState<{date: string, hour: number} | null>(null);
  
  // Ref for the calendar element
  const calendarRef = useRef<HTMLDivElement>(null);
  
  // Get dates for current week
  const weekStart = startOfWeek(currentDate, { weekStartsOn: 1 }); // Start on Monday
  const weekEnd = endOfWeek(currentDate, { weekStartsOn: 1 });
  const daysOfWeek = eachDayOfInterval({ start: weekStart, end: weekEnd });
  
  // Business hours
  const businessHours = Array.from({ length: 12 }, (_, i) => i + 8); // 8:00 - 20:00
  
  // Format functions
  const formatDateHeader = (date: Date) => {
    return format(date, 'EEE, d MMM', { locale: ru });
  };
  
  const formatHour = (hour: number) => {
    return `${hour}:00`;
  };
  
  // Check if a slot has a booking
  const getSlotBooking = (date: string, hour: number): BookingRow | undefined => {
    return bookings.find(booking => {
      const bookingDate = booking.start.split('T')[0];
      const bookingHour = parseInt(booking.start.split('T')[1].split(':')[0], 10);
      return bookingDate === date && bookingHour === hour;
    });
  };
  
  // Check if a slot has a block
  const getSlotBlock = (date: string, hour: number): Block | undefined => {
    return blocks.find(block => {
      const blockStartDate = block.start.split('T')[0];
      const blockStartHour = parseInt(block.start.split('T')[1].split(':')[0], 10);
      const blockEndDate = block.end.split('T')[0];
      const blockEndHour = parseInt(block.end.split('T')[1].split(':')[0], 10);
      
      // Check if date/hour falls within block range
      if (blockStartDate === blockEndDate) {
        // Same day block
        return blockStartDate === date && hour >= blockStartHour && hour < blockEndHour;
      } else {
        // Multi-day block
        // For start date, check if hour is after start hour
        if (blockStartDate === date) {
          return hour >= blockStartHour;
        }
        // For end date, check if hour is before end hour
        else if (blockEndDate === date) {
          return hour < blockEndHour;
        }
        // For dates in between, all hours are blocked
        else if (date > blockStartDate && date < blockEndDate) {
          return true;
        }
        
        return false;
      }
    });
  };
  
  // Check if a slot is in the past
  const isSlotInPast = (date: string, hour: number): boolean => {
    const slotDate = new Date(`${date}T${hour.toString().padStart(2, '0')}:00:00`);
    const now = new Date();
    return slotDate < now;
  };
  
  // Navigation functions
  const goToPreviousWeek = () => {
    setCurrentDate(prev => {
      const newDate = new Date(prev);
      newDate.setDate(prev.getDate() - 7);
      return newDate;
    });
  };
  
  const goToNextWeek = () => {
    setCurrentDate(prev => {
      const newDate = new Date(prev);
      newDate.setDate(prev.getDate() + 7);
      return newDate;
    });
  };
  
  const goToToday = () => {
    setCurrentDate(new Date());
  };
  
  // Handle drag start for a booking
  const handleDragStart = (event: React.DragEvent, booking: BookingRow) => {
    // Only allow dragging of "approved" bookings
    if (booking.status !== 'approved') {
      event.preventDefault();
      return;
    }
    
    setDraggingBooking(booking);
  };
  
  // Handle drag over for a slot
  const handleDragOver = (event: React.DragEvent, date: string, hour: number) => {
    event.preventDefault();
    setDragOverSlot({ date, hour });
  };
  
  // Handle drop for a booking
  const handleDrop = (event: React.DragEvent, date: string, hour: number) => {
    event.preventDefault();
    
    if (!draggingBooking) return;
    
    // Check if slot is in the past
    if (isSlotInPast(date, hour)) {
      alert(t('instructor:messages.past_time_error'));
      return;
    }
    
    // Check if slot is already occupied by another booking or block
    const existingBooking = getSlotBooking(date, hour);
    const existingBlock = getSlotBlock(date, hour);
    
    if (existingBooking && existingBooking.id !== draggingBooking.id) {
      alert(t('instructor:schedule.conflictError'));
      return;
    }
    
    if (existingBlock) {
      alert(t('instructor:schedule.conflictError'));
      return;
    }
    
    // Move the booking
    onMoveBooking(draggingBooking, date, hour);
    
    // Reset drag state
    setDraggingBooking(null);
    setDragOverSlot(null);
  };
  
  // Handle drag end
  const handleDragEnd = () => {
    setDraggingBooking(null);
    setDragOverSlot(null);
  };
  
  // Handle mouse down for block selection
  const handleMouseDown = (date: string, hour: number) => {
    // Only allow block selection on empty slots
    const existingBooking = getSlotBooking(date, hour);
    const existingBlock = getSlotBlock(date, hour);
    
    if (existingBooking || existingBlock) return;
    
    setBlockSelecting(true);
    setBlockStart({ date, hour });
    setBlockEnd({ date, hour });
  };
  
  // Handle mouse over for block selection
  const handleMouseOver = (date: string, hour: number) => {
    if (!blockSelecting) return;
    
    setBlockEnd({ date, hour });
  };
  
  // Handle mouse up for block selection
  const handleMouseUp = () => {
    if (!blockSelecting || !blockStart || !blockEnd) {
      resetBlockSelection();
      return;
    }
    
    // Call the block selection handler
    onBlockSelect(blockStart.date, blockStart.hour, blockEnd.date, blockEnd.hour);
    
    // Reset block selection
    resetBlockSelection();
  };
  
  // Reset block selection
  const resetBlockSelection = () => {
    setBlockSelecting(false);
    setBlockStart(null);
    setBlockEnd(null);
  };
  
  // Check if a slot is within block selection
  const isSlotInBlockSelection = (date: string, hour: number): boolean => {
    if (!blockSelecting || !blockStart || !blockEnd) return false;
    
    // Sort block start and end
    const startDate = blockStart.date < blockEnd.date ? blockStart.date : blockEnd.date;
    const endDate = blockStart.date < blockEnd.date ? blockEnd.date : blockStart.date;
    const startHour = blockStart.date === blockEnd.date 
      ? (blockStart.hour < blockEnd.hour ? blockStart.hour : blockEnd.hour)
      : (startDate === blockStart.date ? blockStart.hour : blockEnd.hour);
    const endHour = blockStart.date === blockEnd.date 
      ? (blockStart.hour < blockEnd.hour ? blockEnd.hour : blockStart.hour)
      : (endDate === blockStart.date ? blockStart.hour : blockEnd.hour);
    
    // Check if date/hour is within selection range
    if (date === startDate && date === endDate) {
      // Selection within same day
      return hour >= startHour && hour <= endHour;
    } else if (date === startDate) {
      // Start date of multi-day selection
      return hour >= startHour;
    } else if (date === endDate) {
      // End date of multi-day selection
      return hour <= endHour;
    } else if (date > startDate && date < endDate) {
      // Date is between start and end dates
      return true;
    }
    
    return false;
  };
  
  // Render the calendar
  return (
    <div 
      ref={calendarRef}
      className="bg-white rounded-lg shadow-sm p-4"
      onMouseUp={handleMouseUp}
    >
      {/* Calendar header */}
      <div className="flex justify-between items-center mb-4">
        {/* Navigation */}
        <div className="flex items-center space-x-2">
          <button
            onClick={goToPreviousWeek}
            className="p-1 rounded-full hover:bg-primary-100"
          >
            <ChevronLeft className="h-5 w-5 text-primary-700" />
          </button>
          
          <button
            onClick={goToToday}
            className="px-3 py-1 text-sm font-medium text-primary-700 hover:bg-primary-100 rounded-md"
          >
            {t('instructor:common.today')}
          </button>
          
          <button
            onClick={goToNextWeek}
            className="p-1 rounded-full hover:bg-primary-100"
          >
            <ChevronRight className="h-5 w-5 text-primary-700" />
          </button>
        </div>
        
        {/* Current date range */}
        <h3 className="text-lg font-medium text-primary-800">
          {format(weekStart, 'MMMM d', { locale: ru })} - {format(weekEnd, 'MMMM d, yyyy', { locale: ru })}
        </h3>
        
        {/* View toggle */}
        <div className="flex items-center bg-primary-100 rounded-lg p-0.5">
          <button
            onClick={() => setViewMode('week')}
            className={`text-xs sm:text-sm px-2 py-1 rounded-md transition-colors ${
              viewMode === 'week' 
                ? 'bg-white text-primary-800 shadow-sm' 
                : 'text-primary-600 hover:text-primary-800'
            }`}
          >
            {t('instructor:schedule.week')}
          </button>
          <button
            onClick={() => setViewMode('month')}
            className={`text-xs sm:text-sm px-2 py-1 rounded-md transition-colors ${
              viewMode === 'month' 
                ? 'bg-white text-primary-800 shadow-sm' 
                : 'text-primary-600 hover:text-primary-800'
            }`}
          >
            {t('instructor:schedule.month')}
          </button>
        </div>
      </div>
      
      {/* Calendar grid */}
      <div className="instructor-calendar-grid">
        {/* Time column */}
        <div className="grid grid-cols-8 gap-1">
          {/* Empty corner */}
          <div className="bg-primary-50 p-2 text-center rounded-md font-medium text-primary-700">
            {t('instructor:common.time')}
          </div>
          
          {/* Day headers */}
          {daysOfWeek.map((day, index) => (
            <div 
              key={index} 
              className={`p-2 text-center rounded-md font-medium ${
                isToday(day) 
                  ? 'bg-primary-200 text-primary-800' 
                  : 'bg-primary-50 text-primary-700'
              }`}
            >
              {formatDateHeader(day)}
            </div>
          ))}
          
          {/* Time slots */}
          {businessHours.map(hour => (
            <React.Fragment key={hour}>
              {/* Hour label */}
              <div className="p-2 text-center font-medium text-primary-700 bg-primary-50 rounded-md">
                {formatHour(hour)}
              </div>
              
              {/* Slots for each day */}
              {daysOfWeek.map((day, dayIndex) => {
                const dateStr = format(day, 'yyyy-MM-dd');
                const booking = getSlotBooking(dateStr, hour);
                const block = getSlotBlock(dateStr, hour);
                const isPast = isSlotInPast(dateStr, hour);
                const isInBlockSelection = isSlotInBlockSelection(dateStr, hour);
                const isHighlighted = dragOverSlot?.date === dateStr && dragOverSlot?.hour === hour;
                
                return (
                  <div
                    key={dayIndex}
                    className={`instructor-time-slot flex items-center justify-center ${
                      isPast ? 'bg-gray-100' : 
                      isHighlighted ? 'bg-primary-100' :
                      isInBlockSelection ? 'drop-preview' : 
                      'bg-white hover:bg-primary-50'
                    }`}
                    onClick={() => !isPast && !booking && !block && onClickSlot(dateStr, hour)}
                    onDragOver={(e) => !isPast && handleDragOver(e, dateStr, hour)}
                    onDrop={(e) => handleDrop(e, dateStr, hour)}
                    onMouseDown={() => !isPast && handleMouseDown(dateStr, hour)}
                    onMouseOver={() => handleMouseOver(dateStr, hour)}
                  >
                    {booking ? (
                      <div 
                        className={`booking-slot ${booking.status} w-full h-full p-2`}
                        draggable={booking.status === 'approved'}
                        onDragStart={(e) => handleDragStart(e, booking)}
                        onDragEnd={handleDragEnd}
                      >
                        <div className="text-sm font-medium">{booking.student.name}</div>
                        <div className="text-xs">{booking.gearbox} • {booking.location.name}</div>
                      </div>
                    ) : block ? (
                      <div className="booking-slot blocked w-full h-full p-2">
                        <div className="text-sm font-medium">Заблокировано</div>
                        {block.reason && (
                          <div className="text-xs text-gray-500">{block.reason}</div>
                        )}
                      </div>
                    ) : null}
                  </div>
                );
              })}
            </React.Fragment>
          ))}
        </div>
      </div>
    </div>
  );
}
