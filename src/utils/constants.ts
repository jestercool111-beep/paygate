import { CardScenario } from '@prisma/client';
import { BillingAddress } from '../providers/cardIssuer/interface';

export const DEFAULT_BILLING_ADDRESS: BillingAddress = {
  line1: '123 Main St',
  city: 'Wilmington',
  state: 'DE',
  postalCode: '19801',
  country: 'US',
};

export const SCENARIO_MCC_WHITELIST: Record<CardScenario, string[]> = {
  AI_TOOLS: ['5734', '5817', '7372', '5818', '4816'],
  CLOUD_SERVICES: ['5734', '7372', '4816', '7379', '5045'],
  AD_PLATFORMS: ['7311', '7379', '7372', '5734'],
  GENERAL: [],
};

export const SCENARIO_DETAILS: Record<
  CardScenario,
  {
    title: string;
    button: string;
    description: string;
    supportedPlatforms: string;
    successRate: string;
    defaultBin: string;
    brand: 'VISA' | 'MASTERCARD';
  }
> = {
  AI_TOOLS: {
    title: '🤖 AI 工具卡',
    button: '🤖 AI 工具卡',
    description: 'OpenAI / Claude / Midjourney / Cursor',
    supportedPlatforms: 'OpenAI ✅ Claude ✅ Midjourney ✅ Cursor ✅',
    successRate: '92%',
    defaultBin: '537148',
    brand: 'MASTERCARD',
  },
  CLOUD_SERVICES: {
    title: '☁️ 云服务卡',
    button: '☁️ 云服务卡',
    description: 'AWS / GCP / Azure / Vercel',
    supportedPlatforms: 'AWS ✅ GCP ✅ Azure ✅ Vercel ✅',
    successRate: '89%',
    defaultBin: '404470',
    brand: 'VISA',
  },
  AD_PLATFORMS: {
    title: '📢 广告投放卡',
    button: '📢 广告投放卡',
    description: 'Google Ads / Meta Ads / TikTok Ads',
    supportedPlatforms: 'Google Ads ✅ Meta Ads ✅ TikTok Ads ✅',
    successRate: '87%',
    defaultBin: '556766',
    brand: 'MASTERCARD',
  },
  GENERAL: {
    title: '🌐 通用消费卡',
    button: '🌐 通用消费卡',
    description: '其他海外在线消费',
    supportedPlatforms: '通用线上商户，限制较少',
    successRate: '85%',
    defaultBin: '537148',
    brand: 'MASTERCARD',
  },
};
