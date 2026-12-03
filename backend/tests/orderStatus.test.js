import { canTransition } from '../src/core/constants/orderStatus.js';

describe('Machine a etats des commandes', () => {
  it('autorise PAID -> ACCEPTED', () => {
    expect(canTransition('PAID', 'ACCEPTED')).toBe(true);
  });
  it('interdit de sauter une etape (PAID -> READY)', () => {
    expect(canTransition('PAID', 'READY')).toBe(false);
  });
  it('les etats terminaux ne bougent plus', () => {
    expect(canTransition('DELIVERED', 'PAID')).toBe(false);
  });
});
