import { describe, expect, it } from 'vitest';
import { hasModuleAccess, isAppModule, isUserRole, toModuleList, type AuthUser } from './auth';

const userWith = (role: AuthUser['role'], permissions: AuthUser['permissions'] = []): AuthUser => ({
  id: 1,
  username: 'someone',
  role,
  permissions,
});

describe('hasModuleAccess', () => {
  it('lets admins and managers into every module', () => {
    expect(hasModuleAccess(userWith('admin'), 'pricing')).toBe(true);
    expect(hasModuleAccess(userWith('manager'), 'logistics')).toBe(true);
  });

  it('lets a user into only the modules they were granted', () => {
    const user = userWith('user', ['dbm']);
    expect(hasModuleAccess(user, 'dbm')).toBe(true);
    expect(hasModuleAccess(user, 'pricing')).toBe(false);
  });

  it('never lets a customer in, even with permissions listed', () => {
    expect(hasModuleAccess(userWith('customer', ['pricing']), 'pricing')).toBe(false);
  });
});

describe('role and module guards', () => {
  it('recognises only known roles', () => {
    expect(isUserRole('manager')).toBe(true);
    expect(isUserRole('superuser')).toBe(false);
    expect(isUserRole(undefined)).toBe(false);
  });

  it('recognises only known modules', () => {
    expect(isAppModule('reports')).toBe(true);
    expect(isAppModule('billing')).toBe(false);
  });

  it('drops unknown or malformed permission entries', () => {
    expect(toModuleList(['dbm', 'billing', 7, 'pricing'])).toEqual(['dbm', 'pricing']);
    expect(toModuleList('dbm')).toEqual([]);
    expect(toModuleList(null)).toEqual([]);
  });
});
