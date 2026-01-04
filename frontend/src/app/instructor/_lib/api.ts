import { BookingRow, Block, TimeSlot } from '../_types/schedule';
import { RequestRow } from '../_types/request';
import { RRule, Exception } from '../_types/availability';
import { InstructorPricing } from '../_types/pricing';

// Helper function to simulate API delay
const delay = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

// Today's overview
export async function getInstructorOverview() {
  await delay(300);
  
  // Current date for testing
  const today = new Date();
  const todayStr = today.toISOString().split('T')[0];
  
  // Mock data
  return {
    kpi: {
      pendingRequests: 5,
      todayConfirmed: 3,
      freeWindows: 2,
      cancelledToday: 1
    },
    today: [
      {
        id: 'booking-1',
        start: `${todayStr}T09:00:00`,
        end: `${todayStr}T10:30:00`,
        status: 'approved',
        student: {
          id: 'stud-1',
          name: 'Алексей Б.',
          phone: '+7 (701) 123-4567'
        },
        gearbox: 'MT',
        location: {
          id: 'loc-1',
          name: 'ТРЦ Мега',
          address: 'пр. Абая, 44'
        }
      },
      {
        id: 'booking-2',
        start: `${todayStr}T12:00:00`,
        end: `${todayStr}T13:30:00`,
        status: 'approved',
        student: {
          id: 'stud-2',
          name: 'Марат К.',
          phone: '+7 (702) 987-6543'
        },
        gearbox: 'AT',
        location: {
          id: 'loc-1',
          name: 'ТРЦ Мега',
          address: 'пр. Абая, 44'
        },
        packageName: 'Стандарт'
      },
      {
        id: 'booking-3',
        start: `${todayStr}T15:00:00`,
        end: `${todayStr}T16:30:00`,
        status: 'approved',
        student: {
          id: 'stud-3',
          name: 'Айман С.',
          phone: '+7 (777) 555-1234'
        },
        gearbox: 'AT',
        location: {
          id: 'loc-2',
          name: 'ТЦ Достык',
          address: 'ул. Сатпаева, 12'
        },
        price: 8000
      }
    ] as BookingRow[]
  };
}

// Requests
export async function getInstructorRequests(params: {
  status?: string;
  dateFrom?: string;
  dateTo?: string;
  type?: string;
  locationId?: string;
}) {
  await delay(400);
  
  // Mock requests data
  const requests: RequestRow[] = [
    {
      id: 'req-1',
      start: '2025-10-23T10:00:00',
      end: '2025-10-23T11:30:00',
      status: 'pending',
      student: {
        id: 'stud-4',
        name: 'Самат А.',
        phone: '+7 (707) 123-0001'
      },
      gearbox: 'AT',
      location: {
        id: 'loc-1',
        name: 'ТРЦ Мега',
        address: 'пр. Абая, 44'
      },
      price: 7500,
      type: 'single',
      responseDeadline: '2025-10-22T20:00:00'
    },
    {
      id: 'req-2',
      start: '2025-10-24T14:00:00',
      end: '2025-10-24T15:30:00',
      status: 'pending',
      student: {
        id: 'stud-5',
        name: 'Анар Ж.',
        phone: '+7 (708) 555-8877'
      },
      gearbox: 'MT',
      location: {
        id: 'loc-2',
        name: 'ТЦ Достык',
        address: 'ул. Сатпаева, 12'
      },
      packageName: 'Базовый',
      type: 'package',
      responseDeadline: '2025-10-22T23:59:59',
      isSeries: true,
      seriesDates: [
        '2025-10-24T14:00:00',
        '2025-10-26T14:00:00',
        '2025-10-28T14:00:00',
        '2025-10-30T14:00:00'
      ]
    },
    {
      id: 'req-3',
      start: '2025-10-23T16:00:00',
      end: '2025-10-23T17:30:00',
      status: 'pending',
      student: {
        id: 'stud-6',
        name: 'Динара К.',
        phone: '+7 (701) 234-5678'
      },
      gearbox: 'AT',
      location: {
        id: 'loc-1',
        name: 'ТРЦ Мега',
        address: 'пр. Абая, 44'
      },
      price: 8000,
      type: 'single',
      responseDeadline: '2025-10-22T18:00:00'
    }
  ];
  
  return requests;
}

// Handle request actions
export async function approveRequest(requestId: string) {
  await delay(300);
  return { ok: true, bookingId: `booking-${Date.now()}` };
}

export async function rejectRequest(requestId: string, reason: string, comment?: string) {
  await delay(300);
  return { ok: true };
}

export async function proposeAlternatives(requestId: string, alternatives: {date: string; time: string}[]) {
  await delay(300);
  return { ok: true };
}

// Schedule
export async function getInstructorSchedule(params: {
  view: 'week' | 'month';
  from: string;
  to: string;
  locationId?: string;
  gearbox?: 'AT' | 'MT';
  status?: string;
}) {
  await delay(500);
  
  // Generate some mock bookings for the period
  const bookings: BookingRow[] = [
    {
      id: 'booking-4',
      start: '2025-10-22T09:00:00',
      end: '2025-10-22T10:30:00',
      status: 'approved',
      student: {
        id: 'stud-7',
        name: 'Канат М.',
        phone: '+7 (707) 111-2233'
      },
      gearbox: 'AT',
      location: {
        id: 'loc-1',
        name: 'ТРЦ Мега',
        address: 'пр. Абая, 44'
      },
      packageName: 'Премиум'
    },
    {
      id: 'booking-5',
      start: '2025-10-22T12:00:00',
      end: '2025-10-22T13:30:00',
      status: 'done',
      student: {
        id: 'stud-8',
        name: 'Асель Т.',
        phone: '+7 (777) 444-3322'
      },
      gearbox: 'MT',
      location: {
        id: 'loc-2',
        name: 'ТЦ Достык',
        address: 'ул. Сатпаева, 12'
      },
      price: 7000,
      comment: 'Хорошо справляется с парковкой'
    },
    {
      id: 'booking-6',
      start: '2025-10-23T14:00:00',
      end: '2025-10-23T15:30:00',
      status: 'requested',
      student: {
        id: 'stud-9',
        name: 'Руслан Н.',
        phone: '+7 (702) 000-9999'
      },
      gearbox: 'AT',
      location: {
        id: 'loc-1',
        name: 'ТРЦ Мега',
        address: 'пр. Абая, 44'
      },
      price: 8000
    }
  ];
  
  // Mock blocks
  const blocks: Block[] = [
    {
      id: 'block-1',
      start: '2025-10-25T09:00:00',
      end: '2025-10-25T18:00:00',
      reason: 'Отпуск'
    }
  ];
  
  return { bookings, blocks };
}

// Schedule actions
export async function moveBooking(bookingId: string, newDate: string, newTime: string) {
  await delay(300);
  // Simulate 10% chance of conflict
  if (Math.random() < 0.1) {
    throw new Error('Conflict with another booking');
  }
  return { ok: true };
}

export async function blockTime(params: {dateFrom: string; dateTo: string; locationId?: string}) {
  await delay(300);
  return { ok: true, blockId: `block-${Date.now()}` };
}

// Availability
export async function getInstructorAvailability() {
  await delay(300);
  
  const rules: RRule[] = [
    {
      id: 'rule-1',
      byWeekday: [1, 3, 5], // Mon, Wed, Fri
      timeFrom: '09:00',
      timeTo: '13:00',
      dtStart: '2025-11-01',
      dtEnd: '2025-12-31',
      location: {
        id: 'loc-1',
        name: 'ТРЦ Мега',
        address: 'пр. Абая, 44'
      }
    },
    {
      id: 'rule-2',
      byWeekday: [2, 4], // Tue, Thu
      timeFrom: '14:00',
      timeTo: '20:00',
      dtStart: '2025-11-01',
      location: {
        id: 'loc-2',
        name: 'ТЦ Достык',
        address: 'ул. Сатпаева, 12'
      }
    }
  ];
  
  const exceptions: Exception[] = [
    {
      id: 'exception-1',
      dateFrom: '2025-12-25',
      dateTo: '2025-12-31',
      reason: 'Новогодние праздники'
    }
  ];
  
  return { rules, exceptions };
}

export async function saveAvailabilityRules(rules: RRule[]) {
  await delay(300);
  return { ok: true };
}

export async function saveExceptions(exceptions: Exception[]) {
  await delay(300);
  return { ok: true };
}

// Sessions
export async function getInstructorSessions(params: {
  status: 'upcoming' | 'done' | 'no_show' | 'late_cancel';
  from?: string;
  to?: string;
}) {
  await delay(300);
  
  const sessions: BookingRow[] = [
    {
      id: 'session-1',
      start: '2025-10-20T10:00:00',
      end: '2025-10-20T11:30:00',
      status: 'done',
      student: {
        id: 'stud-10',
        name: 'Айнур С.',
        phone: '+7 (777) 777-7777'
      },
      gearbox: 'AT',
      location: {
        id: 'loc-1',
        name: 'ТРЦ Мега',
        address: 'пр. Абая, 44'
      },
      packageName: 'Премиум',
      comment: 'Хорошо усваивает материал'
    },
    {
      id: 'session-2',
      start: '2025-10-19T14:00:00',
      end: '2025-10-19T15:30:00',
      status: 'no_show',
      student: {
        id: 'stud-11',
        name: 'Тимур М.',
        phone: '+7 (700) 800-9000'
      },
      gearbox: 'MT',
      location: {
        id: 'loc-2',
        name: 'ТЦ Достык',
        address: 'ул. Сатпаева, 12'
      },
      price: 7000,
      comment: 'Не пришел без предупреждения'
    }
  ];
  
  return sessions;
}

export async function updateSessionStatus(sessionId: string, status: 'done' | 'no_show' | 'late_cancel', comment?: string) {
  await delay(300);
  return { ok: true };
}

// Pricing
export async function getInstructorPricing() {
  await delay(300);
  
  const pricing: InstructorPricing = {
    base: {
      AT: 8000,
      MT: 7000
    },
    perLocation: [
      {
        location: {
          id: 'loc-1',
          name: 'ТРЦ Мега',
          address: 'пр. Абая, 44'
        },
        AT: 8500,
        MT: 7500
      },
      {
        location: {
          id: 'loc-2',
          name: 'ТЦ Достык',
          address: 'ул. Сатпаева, 12'
        },
        AT: 8000,
        MT: 7000
      }
    ]
  };
  
  return pricing;
}

export async function updateInstructorPricing(pricing: InstructorPricing) {
  await delay(300);
  return { ok: true };
}
