// admin-api/modules/auth/providers/sms/aliyunSmsProvider.ts — depth: src/apps/admin-api/modules/auth/providers/sms

import type { ProviderUser, SmsSendResult } from '../types.js';

const REQUIRED_ENV = [
  'ALIYUN_SMS_ACCESS_KEY_ID',
  'ALIYUN_SMS_ACCESS_KEY_SECRET',
  'ALIYUN_SMS_SIGN_NAME',
  'ALIYUN_SMS_TEMPLATE_CODE',
];

function resolveAliyunSmsReady(): boolean {
  return REQUIRED_ENV.every((key) => String(process.env[key] || '').trim().length > 0);
}

export function isAliyunSmsReady(): boolean {
  return resolveAliyunSmsReady();
}

export async function sendSmsCodeByAliyun(_params: unknown): Promise<SmsSendResult> {
  if (!resolveAliyunSmsReady()) {
    throw new Error('aliyun sms provider is not configured');
  }
  throw new Error('aliyun sms provider is not wired in this mvp build');
}

export async function verifySmsCodeByAliyun(_params: unknown): Promise<ProviderUser> {
  if (!resolveAliyunSmsReady()) {
    throw new Error('aliyun sms provider is not configured');
  }
  throw new Error('aliyun sms provider is not wired in this mvp build');
}
