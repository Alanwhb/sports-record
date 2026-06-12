import { describe, it, expect } from '@jest/globals';

describe('Auth Utilities', () => {
  describe('Password Validation', () => {
    it('密码长度至少为 6 位', () => {
      const validatePassword = (password: string): boolean => {
        return password.length >= 6;
      };

      expect(validatePassword('abc12')).toBe(false);
      expect(validatePassword('abc123')).toBe(true);
      expect(validatePassword('')).toBe(false);
    });
  });

  describe('Email Validation', () => {
    it('检查基础邮箱格式', () => {
      const isValidEmail = (email: string): boolean => {
        return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
      };

      expect(isValidEmail('test@example.com')).toBe(true);
      expect(isValidEmail('invalid')).toBe(false);
      expect(isValidEmail('')).toBe(false);
    });
  });
});
