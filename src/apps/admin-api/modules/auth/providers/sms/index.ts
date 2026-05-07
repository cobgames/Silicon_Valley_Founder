// @ts-nocheck — TODO(adr-0011): incremental TS tightening, see ADR-0011 §C2
import { sendSmsCodeByMock, verifySmsCodeByMock } from './mockSmsProvider.js';
import {
  isAliyunSmsReady,
  sendSmsCodeByAliyun,
  verifySmsCodeByAliyun,
} from './aliyunSmsProvider.js';

function resolveSmsProvider() {
  const mode = String(process.env.AUTH_CN_SMS_PROVIDER || 'mock')
    .trim()
    .toLowerCase();
  if (mode === 'aliyun') return 'aliyun';
  return 'mock';
}

function allowSmsMock() {
  const raw = String(process.env.AUTH_CN_SMS_ALLOW_MOCK || '')
    .trim()
    .toLowerCase();
  if (!raw) return true;
  return raw === 'true';
}

function selectSmsHandlers() {
  const provider = resolveSmsProvider();
  if (provider === 'aliyun') {
    if (isAliyunSmsReady()) {
      return {
        sendSmsCode: sendSmsCodeByAliyun,
        verifySmsCode: verifySmsCodeByAliyun,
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

export async function sendSmsCode(params) {
  const handlers = selectSmsHandlers();
  return handlers.sendSmsCode(params);
}

export async function verifySmsCode(params) {
  const handlers = selectSmsHandlers();
  return handlers.verifySmsCode(params);
}
