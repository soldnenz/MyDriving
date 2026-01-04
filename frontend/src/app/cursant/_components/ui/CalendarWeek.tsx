import { useMemo, useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { ChevronLeft, ChevronRight } from 'lucide-react';

interface CalendarWeekProps {
  value: string; // Selected date in YYYY-MM-DD format
  onChange: (date: string) => void;
  busyMap?: Record<string, boolean | number>; // Map of dates to availability (boolean or slot count)
  className?: string;
}

export default function CalendarWeek({
  value,
  onChange,
  busyMap = {},
  className = ''
}: CalendarWeekProps) {
  const { t } = useTranslation();
  const [monthOffset, setMonthOffset] = useState(0); // Смещение для месяцев
  const [weekOffset, setWeekOffset] = useState(0); // Отдельное смещение для недель
  const [viewMode, setViewMode] = useState<'week' | 'month'>('month');
  
  // Generate calendar days based on view mode
  const calendarDays = useMemo(() => {
    const days = [];
    // Используем локальное время для определения сегодняшней даты
    const today = new Date();
    // Получаем дату в локальном timezone (YYYY-MM-DD)
    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, '0');
    const day = String(today.getDate()).padStart(2, '0');
    const todayString = `${year}-${month}-${day}`;
    
    // Создаем дату начала дня для сравнения (локальное время)
    const todayStart = new Date(year, today.getMonth(), today.getDate());
    
    if (viewMode === 'month') {
      // РЕЖИМ МЕСЯЦА - генерируем полный календарь месяца
      
      // Определяем текущий месяц и год
      const currentMonth = today.getMonth();
      const currentYear = today.getFullYear();
      
      // Добавляем смещение месяцев
      let targetMonth = currentMonth + monthOffset;
      let targetYear = currentYear;
      
      // Корректируем год, если месяц выходит за пределы
      while (targetMonth > 11) {
        targetMonth -= 12;
        targetYear += 1;
      }
      while (targetMonth < 0) {
        targetMonth += 12;
        targetYear -= 1;
      }
      
      // Первый день месяца
      const firstDayOfMonth = new Date(targetYear, targetMonth, 1);
      
      // Находим понедельник недели, в которую попадает первый день месяца
      const firstDayOfWeek = firstDayOfMonth.getDay(); // 0 - воскресенье, 1 - понедельник, ...
      const daysToSubtract = firstDayOfWeek === 0 ? 6 : firstDayOfWeek - 1;
      
      // Начальная дата (понедельник первой недели месяца)
      const startDate = new Date(firstDayOfMonth);
      startDate.setDate(firstDayOfMonth.getDate() - daysToSubtract);
      
      // Последний день месяца
      const lastDayOfMonth = new Date(targetYear, targetMonth + 1, 0);
      
      // Количество дней для отображения (4-6 недель в зависимости от месяца)
      // Минимум 28 дней (4 недели), максимум 42 дня (6 недель)
      const totalDays = Math.ceil((daysToSubtract + lastDayOfMonth.getDate()) / 7) * 7;
      
      // Генерируем дни
      for (let i = 0; i < totalDays; i++) {
        const date = new Date(startDate);
        date.setDate(startDate.getDate() + i);
        
        // Форматируем дату в YYYY-MM-DD (локальное время, не UTC)
        const dateYear = date.getFullYear();
        const dateMonth = String(date.getMonth() + 1).padStart(2, '0');
        const dateDay = String(date.getDate()).padStart(2, '0');
        const dateString = `${dateYear}-${dateMonth}-${dateDay}`;
        
        const dayOfWeek = date.toLocaleDateString('ru-RU', { weekday: 'short' });
        const dayOfMonth = date.getDate();
        const month = date.toLocaleDateString('ru-RU', { month: 'long' });
        const year = date.getFullYear();
        const isCurrentMonth = date.getMonth() === targetMonth;
        
        // Check if date has availability - either boolean or number of slots
        let hasAvailability = true;
        let slotsCount = 0;
        
        if (typeof busyMap[dateString] === 'boolean') {
          hasAvailability = busyMap[dateString];
        } else if (typeof busyMap[dateString] === 'number') {
          slotsCount = busyMap[dateString] as number;
          hasAvailability = slotsCount > 0;
        }
        
        // Прошлые даты недоступны (сравниваем только даты, без времени)
        const dateStart = new Date(dateYear, date.getMonth(), date.getDate());
        if (dateStart < todayStart) {
          hasAvailability = false;
        }
        
        days.push({
          dateString,
          dayOfWeek,
          dayOfMonth,
          month,
          year,
          isCurrentMonth,
          isToday: dateString === todayString,
          hasAvailability,
          slotsCount
        });
      }
    } else {
      // РЕЖИМ НЕДЕЛИ - генерируем только одну неделю
      
      // Находим понедельник текущей недели
      const currentDay = today.getDay(); // 0 - воскресенье, 1 - понедельник, ...
      const daysFromMonday = currentDay === 0 ? 6 : currentDay - 1; // Сколько дней прошло с понедельника
      
      // Создаем дату понедельника текущей недели
      const mondayOfCurrentWeek = new Date(today);
      mondayOfCurrentWeek.setDate(today.getDate() - daysFromMonday);
      
      // Добавляем смещение недель (7 дней = 1 неделя)
      const startDate = new Date(mondayOfCurrentWeek);
      startDate.setDate(mondayOfCurrentWeek.getDate() + (weekOffset * 7));
      
      // Генерируем 7 дней, начиная с понедельника
      for (let i = 0; i < 7; i++) {
        const date = new Date(startDate);
        date.setDate(startDate.getDate() + i);
        
        // Форматируем дату в YYYY-MM-DD (локальное время, не UTC)
        const dateYear = date.getFullYear();
        const dateMonth = String(date.getMonth() + 1).padStart(2, '0');
        const dateDay = String(date.getDate()).padStart(2, '0');
        const dateString = `${dateYear}-${dateMonth}-${dateDay}`;
        
        const dayOfWeek = date.toLocaleDateString('ru-RU', { weekday: 'short' });
        const dayOfMonth = date.getDate();
        const month = date.toLocaleDateString('ru-RU', { month: 'long' });
        const year = date.getFullYear();
        
        // Check if date has availability - either boolean or number of slots
        let hasAvailability = true;
        let slotsCount = 0;
        
        if (typeof busyMap[dateString] === 'boolean') {
          hasAvailability = busyMap[dateString];
        } else if (typeof busyMap[dateString] === 'number') {
          slotsCount = busyMap[dateString] as number;
          hasAvailability = slotsCount > 0;
        }
        
        // Прошлые даты недоступны (сравниваем только даты, без времени)
        const dateStart = new Date(dateYear, date.getMonth(), date.getDate());
        if (dateStart < todayStart) {
          hasAvailability = false;
        }
        
        days.push({
          dateString,
          dayOfWeek,
          dayOfMonth,
          month,
          year,
          isCurrentMonth: true, // В режиме недели все дни считаются текущими
          isToday: dateString === todayString,
          hasAvailability,
          slotsCount
        });
      }
    }
    
    return days;
  }, [busyMap, monthOffset, weekOffset, viewMode]);
  
  // Handle navigation based on view mode
  const goToPrevious = () => {
    if (viewMode === 'week') {
      // В режиме недели не позволяем перейти к прошлым неделям
      if (weekOffset > 0) {
        setWeekOffset(weekOffset - 1);
      }
    } else {
      // В режиме месяца не позволяем перейти к прошлым месяцам
      if (monthOffset > 0) {
        setMonthOffset(monthOffset - 1);
      }
    }
  };
  
  const goToNext = () => {
    if (viewMode === 'week') {
      // В режиме недели переключаемся на неделю вперед
      setWeekOffset(weekOffset + 1);
    } else {
      // В режиме месяца переключаемся на месяц вперед
      setMonthOffset(monthOffset + 1);
    }
  };
  
  // Сбрасываем смещения при изменении режима просмотра
  useEffect(() => {
    // При переключении режима просмотра сбрасываем смещения
    if (viewMode === 'week') {
      setWeekOffset(0);
    } else {
      setMonthOffset(0);
    }
  }, [viewMode]);
  
  // Group days into weeks for better display
  const weeks = useMemo(() => {
    const result = [];
    
    // Разбиваем дни по 7 (неделям)
    for (let i = 0; i < calendarDays.length; i += 7) {
      result.push(calendarDays.slice(i, i + 7));
    }
    
    return result;
  }, [calendarDays]);
  
  return (
    <div className={className}>
      {/* Navigation controls */}
      <div className="flex justify-between items-center mb-2 sm:mb-3">
        <div className="flex items-center">
          <button 
            onClick={goToPrevious}
            disabled={(viewMode === 'week' && weekOffset === 0) || (viewMode === 'month' && monthOffset === 0)}
            className="p-1 sm:p-2 rounded-full hover:bg-primary-100 disabled:opacity-50 disabled:cursor-not-allowed"
            aria-label="Предыдущий период"
          >
            <ChevronLeft className="h-4 w-4 sm:h-5 sm:w-5 text-primary-700" />
          </button>
          
          <h4 className="text-sm sm:text-base font-medium text-primary-700 mx-2">
            {(() => {
              // Получаем текущий месяц и год или неделю
              if (calendarDays.length > 0) {
                if (viewMode === 'week' && weeks.length > 0 && weeks[0].length > 0) {
                  // В режиме недели показываем диапазон дат
                  const firstDay = weeks[0][0];
                  const lastDay = weeks[0][6];
                  return `${firstDay.dayOfMonth} ${firstDay.month.slice(0, 3)} - ${lastDay.dayOfMonth} ${lastDay.month.slice(0, 3)}`;
                } else {
                  // В режиме месяца показываем месяц и год
                  const currentMonthDay = calendarDays.find(day => day.isCurrentMonth);
                  if (currentMonthDay) {
                    // Форматируем строку: "Октябрь 2025"
                    const month = currentMonthDay.month.charAt(0).toUpperCase() + currentMonthDay.month.slice(1);
                    return `${month} ${currentMonthDay.year}`;
                  }
                }
              }
              return 'Календарь';
            })()}
          </h4>
          
          <button 
            onClick={goToNext}
            className="p-1 sm:p-2 rounded-full hover:bg-primary-100"
            aria-label="Следующий период"
          >
            <ChevronRight className="h-4 w-4 sm:h-5 sm:w-5 text-primary-700" />
          </button>
        </div>
        
        {/* View mode toggle */}
        <div className="flex items-center bg-primary-100 rounded-lg p-0.5">
          <button
            onClick={() => setViewMode('week')}
            className={`text-xs sm:text-sm px-2 py-1 rounded-md transition-colors ${
              viewMode === 'week' 
                ? 'bg-white text-primary-800 shadow-sm' 
                : 'text-primary-600 hover:text-primary-800'
            }`}
          >
            {t('booking.schedule.view.week')}
          </button>
          <button
            onClick={() => setViewMode('month')}
            className={`text-xs sm:text-sm px-2 py-1 rounded-md transition-colors ${
              viewMode === 'month' 
                ? 'bg-white text-primary-800 shadow-sm' 
                : 'text-primary-600 hover:text-primary-800'
            }`}
          >
            {t('booking.schedule.view.month')}
          </button>
        </div>
      </div>
      
      {/* Weekday headers */}
      <div className="grid grid-cols-7 gap-1 sm:gap-2 mb-1 sm:mb-2">
        {[t('common.weekdays.mon'), t('common.weekdays.tue'), t('common.weekdays.wed'), t('common.weekdays.thu'), t('common.weekdays.fri'), t('common.weekdays.sat'), t('common.weekdays.sun')].map(day => (
          <div key={day} className="text-center text-[10px] sm:text-xs font-medium text-primary-600">
            {day}
          </div>
        ))}
      </div>
      
      {/* Calendar grid */}
      {weeks.map((week, weekIndex) => (
        <div key={`week-${weekIndex}`} className="grid grid-cols-7 gap-1 sm:gap-2 mb-1 sm:mb-3">
          {week.map((day) => (
            <button
              key={day.dateString}
              type="button"
              onClick={() => day.hasAvailability && onChange(day.dateString)}
              disabled={!day.hasAvailability || !day.isCurrentMonth}
              className={`
                flex flex-col items-center justify-center py-1 px-0 sm:p-2 rounded-md sm:rounded-lg transition-all relative
                ${day.dateString === value 
                  ? 'bg-primary-600 text-white shadow-sm sm:shadow-md border sm:border-2 border-primary-700' 
                  : day.hasAvailability && day.isCurrentMonth && day.slotsCount > 0
                    ? 'bg-green-50 hover:bg-green-100 hover:border-green-400 border-2 border-green-300' 
                    : day.hasAvailability && day.isCurrentMonth
                      ? 'bg-white hover:bg-primary-50 hover:border-primary-400 border border-primary-200' 
                      : !day.isCurrentMonth
                        ? 'bg-gray-50 text-gray-400 cursor-not-allowed border border-gray-100 opacity-50'
                        : 'bg-primary-50 text-primary-400 cursor-not-allowed border border-primary-100'
                }
                ${day.isToday && day.dateString !== value ? 'border-primary-400 border sm:border-2' : ''}
                min-h-[28px] sm:min-h-[40px]
              `}
            >
              <span className={`text-sm sm:text-lg ${day.dateString === value ? 'font-bold' : 'font-medium'}`}>
                {day.dayOfMonth}
              </span>
              
              {/* Показываем название месяца только для первого дня месяца или если это первая неделя */}
              {(day.dayOfMonth === 1 || weekIndex === 0) && !day.isCurrentMonth && (
                <span className="text-[8px] sm:text-xs">
                  {day.month.slice(0, 3)}
                </span>
              )}
              
            </button>
          ))}
        </div>
      ))}
    </div>
  );
}
