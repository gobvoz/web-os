import { describe, it, expect } from 'vitest';
import { Role, getSenderRole, hasRolePermission, ROLE_HIERARCHY } from '@core/security/roles';

describe('Permission System - Roles', () => {
  describe('getSenderRole', () => {
    it('should return GUEST for empty sender', () => {
      expect(getSenderRole('')).toBe(Role.GUEST);
    });

    it('should return SYSTEM for kernel', () => {
      expect(getSenderRole('kernel')).toBe(Role.SYSTEM);
    });

    it('should return SYSTEM for system apps', () => {
      expect(getSenderRole('system:taskbar')).toBe(Role.SYSTEM);
      expect(getSenderRole('system:desktop')).toBe(Role.SYSTEM);
      expect(getSenderRole('system:audit-viewer')).toBe(Role.SYSTEM);
    });

    it('should return ADMIN for admin sender', () => {
      expect(getSenderRole('admin:root')).toBe(Role.ADMIN);
    });

    it('should return USER for regular apps', () => {
      expect(getSenderRole('app:123')).toBe(Role.USER);
      expect(getSenderRole('app:calculator')).toBe(Role.USER);
    });

    it('should return GUEST for unknown format', () => {
      expect(getSenderRole('unknown:format')).toBe(Role.GUEST);
      expect(getSenderRole('just-a-string')).toBe(Role.GUEST);
    });
  });

  describe('hasRolePermission', () => {
    it('should grant permission when roles match', () => {
      expect(hasRolePermission(Role.USER, Role.USER)).toBe(true);
      expect(hasRolePermission(Role.ADMIN, Role.ADMIN)).toBe(true);
      expect(hasRolePermission(Role.SYSTEM, Role.SYSTEM)).toBe(true);
    });

    it('should grant permission via hierarchy (higher role has lower role permissions)', () => {
      expect(hasRolePermission(Role.USER, Role.GUEST)).toBe(true);
      expect(hasRolePermission(Role.ADMIN, Role.GUEST)).toBe(true);
      expect(hasRolePermission(Role.ADMIN, Role.USER)).toBe(true);
      expect(hasRolePermission(Role.SYSTEM, Role.GUEST)).toBe(true);
      expect(hasRolePermission(Role.SYSTEM, Role.USER)).toBe(true);
      expect(hasRolePermission(Role.SYSTEM, Role.ADMIN)).toBe(true);
    });

    it('should deny permission when required role is higher', () => {
      expect(hasRolePermission(Role.GUEST, Role.USER)).toBe(false);
      expect(hasRolePermission(Role.GUEST, Role.ADMIN)).toBe(false);
      expect(hasRolePermission(Role.GUEST, Role.SYSTEM)).toBe(false);
      expect(hasRolePermission(Role.USER, Role.ADMIN)).toBe(false);
      expect(hasRolePermission(Role.USER, Role.SYSTEM)).toBe(false);
      expect(hasRolePermission(Role.ADMIN, Role.SYSTEM)).toBe(false);
    });
  });

  describe('ROLE_HIERARCHY', () => {
    it('should have correct hierarchy structure', () => {
      expect(ROLE_HIERARCHY[Role.GUEST]).toEqual([Role.GUEST]);
      expect(ROLE_HIERARCHY[Role.USER]).toEqual([Role.GUEST, Role.USER]);
      expect(ROLE_HIERARCHY[Role.ADMIN]).toEqual([Role.GUEST, Role.USER, Role.ADMIN]);
      expect(ROLE_HIERARCHY[Role.SYSTEM]).toEqual([Role.GUEST, Role.USER, Role.ADMIN, Role.SYSTEM]);
    });
  });
});
