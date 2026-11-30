'use client';

import { useEffect } from 'react';
import { usePathname } from 'next/navigation';

const PROMOTER_COOKIE_NAME = 'boho_promoter_ref';
const PROMOTER_STORAGE_KEY = 'boho_promoter_ref';
const MAX_AGE_SECONDS = 60 * 60 * 24 * 30; // 30 days
const MAX_AGE_MS = MAX_AGE_SECONDS * 1000;

function normalizeCode(raw: string | null | undefined): string {
  return String(raw || '')
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9_-]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function getCookieValue(name: string): string {
  if (typeof document === 'undefined') return '';
  const match = document.cookie.match(new RegExp('(?:^|;\\s*)' + name + '=([^;]*)'));
  return match ? decodeURIComponent(match[1]) : '';
}

function setCookieValue(code: string) {
  if (typeof document === 'undefined' || !code) return;
  document.cookie = `${PROMOTER_COOKIE_NAME}=${encodeURIComponent(code)}; path=/; max-age=${MAX_AGE_SECONDS}; SameSite=Lax`;
}

function saveToStorage(code: string) {
  if (typeof window === 'undefined' || !code) return;
  const payload = JSON.stringify({ code, ts: Date.now() });
  try {
    localStorage.setItem(PROMOTER_STORAGE_KEY, payload);
  } catch (e) {}
  try {
    sessionStorage.setItem(PROMOTER_STORAGE_KEY, code);
  } catch (e) {}
  setCookieValue(code);
}

/**
 * Reads the currently active promoter code (Last-Touch) from URL -> Cookie -> localStorage -> sessionStorage.
 * Also self-heals any missing layer so reloading, navigating back/forward, or reopening the tab never loses attribution.
 */
export function getClientPromoterCode(): string {
  if (typeof window === 'undefined') return '';

  // 1. Check current URL query params first (Last-Touch override)
  try {
    const params = new URLSearchParams(window.location.search);
    const urlRef =
      params.get('ref') ||
      params.get('promotor') ||
      params.get('promoter') ||
      params.get('p');
    const cleanUrlCode = normalizeCode(urlRef);
    if (cleanUrlCode) {
      saveToStorage(cleanUrlCode);
      return cleanUrlCode;
    }
  } catch (e) {}

  // 2. Check Cookie (set by middleware or previous page visit)
  const cookieCode = normalizeCode(getCookieValue(PROMOTER_COOKIE_NAME));

  // 3. Check localStorage
  let localCode = '';
  try {
    const rawLocal = localStorage.getItem(PROMOTER_STORAGE_KEY);
    if (rawLocal) {
      if (rawLocal.startsWith('{')) {
        const parsed = JSON.parse(rawLocal);
        if (!parsed.ts || Date.now() - Number(parsed.ts) <= MAX_AGE_MS) {
          localCode = normalizeCode(parsed.code);
        } else {
          localStorage.removeItem(PROMOTER_STORAGE_KEY);
        }
      } else {
        localCode = normalizeCode(rawLocal);
      }
    }
  } catch (e) {}

  // 4. Check sessionStorage
  let sessionCode = '';
  try {
    sessionCode = normalizeCode(sessionStorage.getItem(PROMOTER_STORAGE_KEY));
  } catch (e) {}

  // Self-heal across all storage mechanisms (cookie takes priority over older localStorage if middleware updated it)
  const activeCode = cookieCode || localCode || sessionCode;
  if (activeCode) {
    saveToStorage(activeCode);
  }

  return activeCode;
}

/**
 * Invisible background tracker component mounted in RootLayout.
 * Synchronizes URL referral params, HTTP cookies, localStorage, and sessionStorage on every navigation.
 */
export default function PromoterTracker() {
  const pathname = usePathname();

  useEffect(() => {
    getClientPromoterCode();
  }, [pathname]);

  return null;
}
