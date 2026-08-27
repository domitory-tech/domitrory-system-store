/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { User } from '../types';

export const SESSION_STORAGE_KEY = 'gas_store_auth_session';
export const SESSION_DURATION_MS = 24 * 60 * 60 * 1000; // 1 วัน (24 ชั่วโมง)

export interface StoredSession {
  user: User;
  loginTime: number; // timestamp ms
  expiresAt: number; // timestamp ms
}

/**
 * บันทึก Session การเข้าสู่ระบบ โดยกำหนดอายุ 1 วัน (24 ชั่วโมง)
 */
export function saveSession(user: User): void {
  try {
    const now = Date.now();
    const session: StoredSession = {
      user,
      loginTime: now,
      expiresAt: now + SESSION_DURATION_MS,
    };
    localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(session));
  } catch (error) {
    console.error('Failed to save session to localStorage:', error);
  }
}

/**
 * ดึงข้อมูล Session ปัจจุบัน หากหมดอายุ (เกิน 1 วัน) จะลบทิ้งอัตโนมัติและคืนค่า null
 */
export function getStoredSession(): StoredSession | null {
  try {
    const item = localStorage.getItem(SESSION_STORAGE_KEY);
    if (!item) return null;

    const session: StoredSession = JSON.parse(item);
    if (!session || !session.user || !session.expiresAt) {
      clearStoredSession();
      return null;
    }

    const now = Date.now();
    // ตรวจสอบว่า session หมดอายุ (เกิน 1 วัน) หรือยัง
    if (now >= session.expiresAt) {
      clearStoredSession();
      return null;
    }

    return session;
  } catch (error) {
    console.error('Failed to parse session from localStorage:', error);
    clearStoredSession();
    return null;
  }
}

/**
 * ดึงเฉพาะ Object ข้อมูล User จาก Session ที่ยังไม่หมดอายุ
 */
export function getSessionUser(): User | null {
  const session = getStoredSession();
  return session ? session.user : null;
}

/**
 * ล้าง Session เมื่อผู้ใช้งานกดออกจากระบบ (Logout)
 */
export function clearStoredSession(): void {
  try {
    localStorage.removeItem(SESSION_STORAGE_KEY);
  } catch (error) {
    console.error('Failed to clear session from localStorage:', error);
  }
}

/**
 * อัปเดตข้อมูลผู้ใช้งานใน Session (เช่น เปลี่ยนชื่อ/สิทธิ์) โดยคงเวลาหมดอายุเดิมไว้
 */
export function updateSessionUser(updatedUser: User): void {
  try {
    const session = getStoredSession();
    if (session) {
      session.user = updatedUser;
      localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(session));
    }
  } catch (error) {
    console.error('Failed to update session user:', error);
  }
}
