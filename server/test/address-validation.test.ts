import assert from 'node:assert/strict';
import test from 'node:test';
import { formatStructuredAddress, validateStructuredAddress } from '@onecall/shared';
import { createBookingSchema } from '../src/validators/booking.js';

const address = { houseUnit: 'Flat 302', buildingStreet: 'Al Noor Apartment, MG Road', areaLocality: 'Mumbra', landmark: 'Near City Hospital', city: 'Thane' };

test('accepts and formats a complete structured address', () => {
  assert.deepEqual(validateStructuredAddress(address).errors, {});
  assert.equal(formatStructuredAddress(address), 'Flat 302, Al Noor Apartment, MG Road, Mumbra, Near City Hospital, Thane');
});

test('omits an empty landmark and normalises whitespace', () => {
  assert.equal(formatStructuredAddress({ ...address, houseUnit: ' Flat   302 ', landmark: '   ', city: ' Navi   Mumbai ' }), 'Flat 302, Al Noor Apartment, MG Road, Mumbra, Navi Mumbai');
});

test('rejects symbols, repeated junk, missing fields, and a numeric city', () => {
  const checked = validateStructuredAddress({ houseUnit: '@@@', buildingStreet: 'aaaaaaaaaaaa', areaLocality: '', landmark: '...', city: '12345' });
  assert.ok(checked.errors.houseUnit); assert.ok(checked.errors.buildingStreet); assert.ok(checked.errors.areaLocality); assert.ok(checked.errors.landmark); assert.ok(checked.errors.city);
});

test('allows normal address punctuation', () => {
  const checked = validateStructuredAddress({ houseUnit: 'Room 7/A', buildingStreet: 'B-12, Main Rd. #4', areaLocality: 'Sector-15', landmark: 'Opp. Bank', city: 'Navi Mumbai' });
  assert.equal(checked.valid, true);
});

test('server schema rejects invalid structured addresses', () => {
  const result = createBookingSchema.safeParse({ customerName: 'Asha Patil', customerPhone: '+919999999999', ...address, city: '111111', serviceId: '11111111-1111-4111-8111-111111111111', requestedDate: '2030-08-20', requestedTime: '09:00' });
  assert.equal(result.success, false);
});
