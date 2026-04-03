import type { User, Wallet } from '@prisma/client';
import type { PrismaClient } from '@prisma/client';
import { CardScenario } from '@prisma/client';
import { Context, Scenes } from 'telegraf';

export interface AppSceneSession extends Scenes.SceneSessionData {
  selectedScenario?: CardScenario;
}

export interface AppSession extends Scenes.SceneSession<AppSceneSession> {}

export interface AppUser extends User {
  wallet: Wallet | null;
}

export interface AppContext extends Context {
  db: PrismaClient;
  user: AppUser;
  session: AppSession;
  scene: Scenes.SceneContextScene<AppContext, AppSceneSession>;
}
