import { Scenes } from 'telegraf';
import { AppContext } from '../types';

export const topupCardScene = new Scenes.BaseScene<AppContext>('topupCard');

topupCardScene.enter(async (ctx) => {
  await ctx.reply('卡片充值流程将在后续任务实现。');
  await ctx.scene.leave();
});
