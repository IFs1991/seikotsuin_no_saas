export function atomicBookingEnabled() {
  return ['true', 'suspended'].includes(
    process.env.PUBLIC_BOOKING_ATOMIC_V1 ?? ''
  );
}

export function atomicBookingSuspended() {
  return process.env.PUBLIC_BOOKING_ATOMIC_V1 === 'suspended';
}
