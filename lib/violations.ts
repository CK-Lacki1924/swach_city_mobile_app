import type { TFunction } from 'i18next';

// E-04 shared types and helpers for the violation screens

export type OffenderType = 'vehicle' | 'business' | 'property' | 'unknown';

export interface FineType {
  id: string;
  code: string;
  name: string;
  amount: number;
}

export interface Violation {
  id: string;
  fineType?: FineType;
  offenderType: OffenderType;
  offenderDetail: string | null;
  address: string;
  imageUrls: string[];
  status: 'pending' | 'confirmed' | 'rejected';
  reviewNote: string | null;
  fineAmount: number | null;
  fineStatus: 'none' | 'issued' | 'paid' | 'waived';
  rewardPoints: number | null;
  createdAt: string;
}

// Points the backend credits by default when an officer confirms a report (routes/violations.js)
export const REPORTER_POINTS = 25;

export const rupees = (n: number | null | undefined) => `₹${Math.round(n ?? 0).toLocaleString('en-IN')}`;

// The seeded offences are translated by code; ones officers add later show their own name
export const offenceName = (t: TFunction, ft?: Pick<FineType, 'code' | 'name'>) =>
  ft ? t(`offences.${ft.code}`, { defaultValue: ft.name }) : '';
