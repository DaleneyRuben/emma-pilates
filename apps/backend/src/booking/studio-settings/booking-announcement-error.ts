export type BookingAnnouncementErrorCode =
  'booking_already_open' | 'no_classes_in_first_week';

export class BookingAnnouncementError extends Error {
  constructor(readonly code: BookingAnnouncementErrorCode) {
    super(
      code === 'booking_already_open'
        ? 'Booking is open already'
        : 'The first week has no classes',
    );
    this.name = 'BookingAnnouncementError';
  }
}
