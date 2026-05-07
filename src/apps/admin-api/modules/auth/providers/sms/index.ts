// admin-api/modules/auth/providers/sms/index.ts — depth: src/apps/admin-api/modules/auth/providers/sms

import { sendSmsCodeByMock, verifySmsCodeByMock } from './mockSmsProvider.js';
import {
  isAliyunSmsReady,
  sendSmsCodeByAliyun,
  verifySmsCodeByAliyun,
} from './aliyunSmsProvider.js';
import type { CacheClient } from '../../../cache/redisClient.js';
import type { Repository } from '../../../repository/index.js';
import type { ProviderUser, SmsSendResult } from '../types.js';

interface SendArgs {
  repository: Repository;
  cache: CacheClient;
  phone: unknown;
}

interface VerifyArgs extends SendArgs {
  code: unknown;
}

interface SmsHandlers {
  sendSmsCode: (args: SendArgs) => Promise<SmsSendResult>;
  verifySmsCode: (args: VerifyArgs) => Promise<ProviderUser>;
}

function resolveSmsProvider(): 'aliyun' | 'mock' {
  const mode = String(process.env.AUTH_CN_SMS_PROVIDER || 'mock')
    .trim()
    .toLowerCase();
  if (mode === 'aliyun') return 'aliyun';
  return 'mock';
}

function allowSmsMock(): boolean {
  const raw = String(process.env.AUTH_CN_SMS_ALLOW_MOCK || '')
    .trim()
    .toLowerCase();
  if (!raw) return true;
  return raw === 'true';
}

function selectSmsHandlers(): SmsHandlers {
  const provider = resolveSmsProvider();
  if (provider === 'aliyun') {
    if (isAliyunSmsReady()) {
      return {
        sendSmsCode: sendSmsCodeByAliyun as SmsHandlers['sendSmsCode'],
        verifySmsCode: verifySmsCodeByAliyun as SmsHandlers['verifySmsCode'],
      };
    }
    if (!allowSmsMock()) {
      throw new Error('sms provider is not configured');
    }
  }
  return {
    sendSmsCode: sendSmsCodeByMock,
    verifySmsCode: verifySmsCodeByMock,
  };
}

export async function sendSmsCode(params: SendArgs): Promise<SmsSendResult> {
  const handlers = selectSmsHandlers();
  return handlers.sendSmsCode(params);
}

export async function verifySmsCode(params: VerifyArgs): Promise<ProviderUser> {
  const handlers = selectSmsHandlers();
  return handlers.verifySmsCode(params);
}
