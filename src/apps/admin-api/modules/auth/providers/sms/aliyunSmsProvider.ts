// @ts-nocheck — TODO(adr-0011): incremental TS tightening, see ADR-0011 §C2
const REQUIRED_ENV = [
  'ALIYUN_SMS_ACCESS_KEY_ID',
  'ALIYUN_SMS_ACCESS_KEY_SECRET',
  'ALIYUN_SMS_SIGN_NAME',
  'ALIYUN_SMS_TEMPLATE_CODE',
];

function resolveAliyunSmsReady() {
  return REQUIRED_ENV.every((key) => String(process.env[key] || '').trim().length > 0);
}

export function isAliyunSmsReady() {
  return resolveAliyunSmsReady();
}

export async function sendSmsCodeByAliyun(_params) {
  if (!resolveAliyunSmsReady()) {
    throw new Error('aliyun sms provider is not configured');
  }
  throw new Error('aliyun sms provider is not wired in this mvp build');
}

export async function verifySmsCodeByAliyun(_params) {
  if (!resolveAliyunSmsReady()) {
    throw new Error('aliyun sms provider is not configured');
  }
  throw new Error('aliyun sms provider is not wired in this mvp build');
}
