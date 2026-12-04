import { describe, expect, it } from 'vitest';
import { createBookingState, EMPTY_BOOKING } from '../../src/app/core/booking-state';

function fillValidRequest(state: ReturnType<typeof createBookingState>): void {
  state.updateField('name', 'Ada Lovelace');
  state.updateField('email', 'ada@example.com');
  state.updateField('serviceId', 'cut-and-beard');
  state.updateField('date', '2026-12-20');
  state.updateField('time', '11:15');
}

describe('createBookingState', () => {
  it('starts empty with no confirmation or errors', () => {
    const state = createBookingState();

    expect(state.draft()).toEqual(EMPTY_BOOKING);
    expect(state.confirmation()).toBeNull();
    expect(state.errors()).toEqual({});
    expect(state.hasErrors()).toBe(false);
    expect(state.submitted()).toBe(false);
    expect(state.selectedService()).toBeNull();
  });

  it('tracks the selected service through a computed signal', () => {
    const state = createBookingState();

    state.updateField('serviceId', 'beard-trim');

    expect(state.selectedService()?.name).toBe('Beard Trim & Shape');
    expect(state.selectedService()?.price).toBe(18);
  });

  it('rejects an incomplete request with field errors', () => {
    const state = createBookingState();

    expect(state.submit()).toBe(false);
    expect(state.submitted()).toBe(true);
    expect(state.hasErrors()).toBe(true);
    expect(state.errors().name).toBe('Please enter your name.');
    expect(state.confirmation()).toBeNull();
  });

  it('creates a confirmation for a valid request', () => {
    const state = createBookingState();
    fillValidRequest(state);

    expect(state.submit()).toBe(true);
    expect(state.hasErrors()).toBe(false);
    expect(state.confirmation()).toEqual({
      customerName: 'Ada Lovelace',
      serviceName: 'Cut & Beard Combo',
      servicePrice: '£45',
      serviceDuration: '1 hr',
      date: '2026-12-20',
      time: '11:15',
      contactEmail: 'ada@example.com',
    });
  });

  it('revalidates live after a failed submit', () => {
    const state = createBookingState();

    state.submit();
    expect(state.errors().name).toBe('Please enter your name.');

    state.updateField('name', 'Ada Lovelace');

    expect(state.errors().name).toBeUndefined();
    expect(state.hasErrors()).toBe(true);
  });

  it('reset clears the draft, errors, and confirmation', () => {
    const state = createBookingState();
    fillValidRequest(state);
    state.submit();

    state.reset();

    expect(state.draft()).toEqual(EMPTY_BOOKING);
    expect(state.confirmation()).toBeNull();
    expect(state.errors()).toEqual({});
    expect(state.submitted()).toBe(false);
  });
});
