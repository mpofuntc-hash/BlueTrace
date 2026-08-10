// @bluetrace/shared — Shared types, enums, constants

// ---------- Roles & Platforms ----------

export enum UserRole {
  SUPER_ADMIN = 'SUPER_ADMIN',
  SITE_MANAGER = 'SITE_MANAGER',
  AREA_MANAGER = 'AREA_MANAGER',
  SHEQ = 'SHEQ',
  GM = 'GM',
  SITE_ADMIN = 'SITE_ADMIN',
}

export enum UserPlatform {
  WEB = 'WEB',
  MOBILE = 'MOBILE',
  BOTH = 'BOTH',
}

export const ROLE_LABELS: Record<UserRole, string> = {
  [UserRole.SUPER_ADMIN]: 'Super Admin',
  [UserRole.SITE_MANAGER]: 'Site Manager',
  [UserRole.AREA_MANAGER]: 'Area Manager',
  [UserRole.SHEQ]: 'SHEQ Officer',
  [UserRole.GM]: 'General Manager',
  [UserRole.SITE_ADMIN]: 'Site Admin (Mobile)',
};

export const PLATFORM_LABELS: Record<UserPlatform, string> = {
  [UserPlatform.WEB]: 'Web Dashboard',
  [UserPlatform.MOBILE]: 'Mobile App',
  [UserPlatform.BOTH]: 'Both',
};

// Web dashboard roles (can access web app)
export const WEB_ROLES = [
  UserRole.SUPER_ADMIN,
  UserRole.SITE_MANAGER,
  UserRole.AREA_MANAGER,
  UserRole.SHEQ,
  UserRole.GM,
];

// Mobile app roles (can access mobile app)
export const MOBILE_ROLES = [
  UserRole.SITE_ADMIN,
  UserRole.SITE_MANAGER,
];

// ---------- Capture Modules ----------

export enum CaptureModule {
  HANDOVER = 'handover',
  PPE = 'ppe',
  REMEDIAL = 'remedial',
  CCV = 'ccv',
  HYGIENE = 'hygiene',
  NCR = 'ncr',
  IINM = 'iinm',
  QR_SCAN = 'qr_scan',
}

export const MODULE_LABELS: Record<CaptureModule, string> = {
  [CaptureModule.HANDOVER]: 'Daily Handover',
  [CaptureModule.PPE]: 'PPE & Equipment Recon',
  [CaptureModule.REMEDIAL]: 'Remedials',
  [CaptureModule.CCV]: 'Chemical Concentration Verification',
  [CaptureModule.HYGIENE]: 'Daily Hygiene Check',
  [CaptureModule.NCR]: 'Non-Conformance Report',
  [CaptureModule.IINM]: 'Injury / Incident / Near Miss',
  [CaptureModule.QR_SCAN]: 'QR Scan (Proof of Presence)',
};

export const MODULE_ICONS: Record<CaptureModule, string> = {
  [CaptureModule.HANDOVER]: '📋',
  [CaptureModule.PPE]: '🦺',
  [CaptureModule.REMEDIAL]: '🔧',
  [CaptureModule.CCV]: '🧪',
  [CaptureModule.HYGIENE]: '✨',
  [CaptureModule.NCR]: '⚠️',
  [CaptureModule.IINM]: '🚨',
  [CaptureModule.QR_SCAN]: '📷',
};

// ---------- Status Enums ----------

export enum HandoverStatus {
  PENDING = 'PENDING',
  IN_PROGRESS = 'IN_PROGRESS',
  READY = 'READY',
  BLOCKED = 'BLOCKED',
  SIGNED_OFF = 'SIGNED_OFF',
}

export enum RemedialStatus {
  OPEN = 'OPEN',
  IN_PROGRESS = 'IN_PROGRESS',
  RESOLVED = 'RESOLVED',
  ESCALATED = 'ESCALATED',
}

export enum NCRStatus {
  OPEN = 'OPEN',
  INVESTIGATING = 'INVESTIGATING',
  ACTION_PENDING = 'ACTION_PENDING',
  CLOSED = 'CLOSED',
}

export enum IINMType {
  INJURY = 'INJURY',
  INCIDENT = 'INCIDENT',
  NEAR_MISS = 'NEAR_MISS',
}

export enum IINMStatus {
  REPORTED = 'REPORTED',
  UNDER_INVESTIGATION = 'UNDER_INVESTIGATION',
  RESOLVED = 'RESOLVED',
  ESCALATED = 'ESCALATED',
}

export enum SyncStatus {
  PENDING = 'PENDING',
  SYNCING = 'SYNCING',
  SYNCED = 'SYNCED',
  FAILED = 'FAILED',
  CONFLICT = 'CONFLICT',
}

export enum ExceptionType {
  ADD = 'ADD',
  DISABLE = 'DISABLE',
  MODIFY = 'MODIFY',
}

// ---------- MCS ----------

export enum MCSCategory {
  CHEMICAL = 'Chemical',
  EQUIPMENT = 'Equipment',
  METHOD = 'Method',
  PPE = 'PPE',
}

// ---------- API Response Types ----------

export interface ApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
}

export interface PaginatedResponse<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

// ---------- Sync Payload Types ----------

export interface SyncPayload {
  module: CaptureModule;
  deviceId?: string;
  records: SyncRecordPayload[];
}

export interface SyncRecordPayload {
  clientId: string; // local ID on mobile device
  data: Record<string, unknown>;
  photos?: string[]; // base64 or file paths
  createdAt: string; // ISO timestamp from device
}

export interface SyncResult {
  clientId: string;
  serverId: string;
  status: 'synced' | 'conflict' | 'failed';
  error?: string;
}

// ---------- QR Code ----------

export interface QRCodeData {
  code: string;
  areaId: string;
  areaName: string;
  siteId: string;
  siteName: string;
  version: number;
}

// ---------- Dashboard Metrics ----------

export interface DashboardMetrics {
  activeSites: number;
  totalAreas: number;
  openIncidents: number;
  pendingHandovers: number;
  blockedAreas: number;
  readyAreas: number;
  complianceScore: number;
  syncPending: number;
}
