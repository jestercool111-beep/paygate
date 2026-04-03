import { InlineKeyboardMarkup } from 'telegraf/types';

export function mainMenuKeyboard(): InlineKeyboardMarkup {
  return {
    inline_keyboard: [
      [
        { text: '💳 开新卡', callback_data: 'menu:newcard' },
        { text: '👛 充值 USDT', callback_data: 'menu:deposit' },
      ],
      [
        { text: '📋 我的卡片', callback_data: 'menu:mycards' },
        { text: '📊 交易记录', callback_data: 'menu:history' },
      ],
      [
        { text: '🎁 推荐好友', callback_data: 'menu:referral' },
        { text: '⚙️ 设置', callback_data: 'menu:settings' },
      ],
    ],
  };
}
