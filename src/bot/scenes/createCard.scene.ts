import { Scenes } from 'telegraf';
import { CardScenario } from '@prisma/client';
import { config } from '../../config';
import { CardService } from '../../services/card.service';
import { SCENARIO_DETAILS, SCENARIO_MCC_WHITELIST } from '../../utils/constants';
import { AppContext } from '../types';

export const createCardScene = new Scenes.BaseScene<AppContext>('createCard');

function getCallbackData(ctx: AppContext): string | undefined {
  return ctx.callbackQuery && 'data' in ctx.callbackQuery ? ctx.callbackQuery.data : undefined;
}

function scenarioKeyboard() {
  return {
    inline_keyboard: [
      [{ text: SCENARIO_DETAILS.AI_TOOLS.button, callback_data: 'create-card:scenario:AI_TOOLS' }],
      [{ text: SCENARIO_DETAILS.CLOUD_SERVICES.button, callback_data: 'create-card:scenario:CLOUD_SERVICES' }],
      [{ text: SCENARIO_DETAILS.AD_PLATFORMS.button, callback_data: 'create-card:scenario:AD_PLATFORMS' }],
      [{ text: SCENARIO_DETAILS.GENERAL.button, callback_data: 'create-card:scenario:GENERAL' }],
      [{ text: '❌ 取消', callback_data: 'create-card:cancel' }],
    ],
  };
}

createCardScene.enter(async (ctx) => {
  ctx.scene.session.selectedScenario = undefined;

  await ctx.reply('🔹 选择卡片用途：', {
    reply_markup: scenarioKeyboard(),
  });
});

createCardScene.action(/^create-card:scenario:(.+)$/, async (ctx) => {
  await ctx.answerCbQuery('加载中...');

  try {
    const scenario = ctx.match[1] as CardScenario;
    ctx.scene.session.selectedScenario = scenario;

    const details = SCENARIO_DETAILS[scenario];
    const cardService = new CardService(ctx.db);
    const selectedBin = await cardService.selectBinForScenario(scenario);
    const walletBalance = Number(ctx.user.wallet?.balanceUsd?.toString() ?? 0).toFixed(2);

    await ctx.editMessageText(
      [
        details.title,
        `• BIN 段: ${selectedBin.binNumber} (${selectedBin.brand})`,
        `• 已测试平台: ${details.supportedPlatforms}`,
        `• 首次授权成功率: ${details.successRate}`,
        `• 开卡费: $${config.business.cardCreationFeeUsd.toFixed(2)}`,
        `• 支持 MCC: ${SCENARIO_MCC_WHITELIST[scenario].join(', ') || '无限制'}`,
        '',
        `您的钱包余额: $${walletBalance}`,
      ].join('\n'),
      {
        reply_markup: {
          inline_keyboard: [
            [{ text: `✅ 确认开卡 $${config.business.cardCreationFeeUsd.toFixed(2)}`, callback_data: 'create-card:confirm' }],
            [{ text: '⬅️ 返回选择', callback_data: 'create-card:back' }],
          ],
        },
      },
    );
  } catch (error) {
    console.error('Create card scenario selection failed', {
      error,
      fromId: ctx.from?.id,
      callbackData: getCallbackData(ctx),
    });
    await ctx.reply('卡片用途加载失败，请重试一次。');
  }
});

createCardScene.action('create-card:back', async (ctx) => {
  ctx.scene.session.selectedScenario = undefined;
  await ctx.answerCbQuery();
  await ctx.editMessageText('🔹 选择卡片用途：', {
    reply_markup: scenarioKeyboard(),
  });
});

createCardScene.action('create-card:confirm', async (ctx) => {
  await ctx.answerCbQuery('处理中...');

  try {
    const scenario = ctx.scene.session.selectedScenario;
    if (!scenario) {
      await ctx.reply('未找到已选择的卡片场景，请重新发起开卡。');
      await ctx.scene.leave();
      return;
    }

    const walletBalance = Number(ctx.user.wallet?.balanceUsd?.toString() ?? 0);
    if (walletBalance < config.business.cardCreationFeeUsd) {
      await ctx.reply(`余额不足，当前开卡费为 $${config.business.cardCreationFeeUsd.toFixed(2)}。`);
      await ctx.scene.leave();
      return;
    }

    const cardService = new CardService(ctx.db);
    const card = await cardService.createCardForUser(ctx.user.id, scenario);

    await ctx.db.wallet.update({
      where: { userId: ctx.user.id },
      data: {
        balanceUsd: { decrement: config.business.cardCreationFeeUsd },
      },
    });

    const maskedNumber = `${card.binNumber} **** **** ${card.last4}`;
    const address = card.billingAddress as {
      line1: string;
      city: string;
      state: string;
      postalCode: string;
      country: string;
    };

    await ctx.editMessageText(
      [
        `✅ ${SCENARIO_DETAILS[scenario].title}创建成功！`,
        '',
        `卡号: ${maskedNumber}`,
        `有效期: ${String(card.expiryMonth).padStart(2, '0')}/${card.expiryYear}`,
        'CVV: ***',
        '完整卡信息查看与自动删除将在后续任务补齐。',
        '',
        '账单地址:',
        `${address.line1}, ${address.city}, ${address.state} ${address.postalCode}, ${address.country}`,
        '',
        `卡内余额: $${Number(card.balanceUsd.toString()).toFixed(2)}`,
      ].join('\n'),
      {
        reply_markup: {
          inline_keyboard: [
            [{ text: '💰 立即充值', callback_data: 'menu:deposit' }],
            [{ text: '📋 返回主菜单', callback_data: 'create-card:done' }],
          ],
        },
      },
    );

    ctx.scene.session.selectedScenario = undefined;
    await ctx.scene.leave();
  } catch (error) {
    console.error('Create card confirmation failed', {
      error,
      fromId: ctx.from?.id,
      callbackData: getCallbackData(ctx),
    });
    await ctx.reply('开卡失败，请稍后重试。');
  }
});

createCardScene.action('create-card:cancel', async (ctx) => {
  await ctx.answerCbQuery('已取消开卡');
  await ctx.editMessageText('已取消开卡流程。');
  await ctx.scene.leave();
});

createCardScene.action('create-card:done', async (ctx) => {
  await ctx.answerCbQuery();
  await ctx.editMessageText('开卡流程已完成，可继续使用其他功能。');
});
