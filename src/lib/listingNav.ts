/**
 * 매물 상세 화면(/listing)으로 매물 객체와 시세 요약을 손실 없이 전달해요.
 */
import { router } from 'expo-router';
import type { Listing } from './api';

export interface MarketStats {
  median: number;
  min: number;
  max: number;
  count: number;
}

export interface SelectedListingPayload {
  listing: Listing;
  q?: string;
  stats?: MarketStats;
  savedPrice?: number;
}

let current: SelectedListingPayload | null = null;

export function getSelectedListing(): SelectedListingPayload | null {
  return current;
}

export function openListingDetail(payload: SelectedListingPayload) {
  current = payload;
  router.push('/listing');
}
