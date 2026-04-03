import { MiddlewareFn } from 'telegraf';
import { AppContext } from '../types';

export const rateLimitMiddleware: MiddlewareFn<AppContext> = async (_ctx, next) => {
  await next();
};
