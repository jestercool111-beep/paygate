# AI PayGate Bot

Telegram 虚拟卡 Bot MVP，面向 AI 工具、云服务和广告投放等海外支付场景。当前仓库已经具备最小可运行的 bot、充值监听和交易 webhook 主链路，适合作为后续继续迭代的开发底座。

## 当前已实现

- Telegram Bot 基础框架
- `Fastify + Telegraf + Prisma` 应用入口
- Telegram webhook 接收与校验
- 用户自动注册中间件
- `/start` 欢迎消息与主菜单
- `/newcard` 开卡向导的 MVP 流程
- 发卡抽象接口 `CardIssuerProvider`
- `MockCardIssuer` 模拟发卡
- 卡号与 CVV 的 AES-256-GCM 加密存储
- `/deposit` 充值入口与 TRC20 地址分配
- TRC20 充值监听 worker
- 充值记录入库、确认数推进、钱包余额更新
- 发卡交易 webhook 接收
- 交易记录 upsert、卡余额同步
- Telegram 实时消费提醒
- 最小推荐返佣入库逻辑

## 当前未完成

- 真实 TronGrid / EVM 链上接入
- 真实发卡供应商 API 接入
- `/mycards`、`/history`、`/referral` 等完整业务页面
- 完整的卡敏感信息查看与自动删除
- `/topup` 卡充值流程
- 完整 AML、限流、Sentry、单元测试、Docker 部署

## 目录概览

```text
src/
  bot/                  Telegram Bot 命令、场景与中间件
  config/               环境变量读取
  providers/            发卡与区块链接口抽象
  services/             钱包、充值、交易、通知等业务逻辑
  workers/              后台轮询任务
prisma/
  schema.prisma         当前数据库模型
scripts/
  simulate-deposit.ts   本地模拟 TRC20 充值
```

## 技术栈

- Node.js 18+
- TypeScript
- Telegraf v4
- Fastify
- Prisma
- PostgreSQL

## 快速开始

### 1. 安装依赖

```bash
npm install
```

### 2. 配置环境变量

复制 `.env.example` 为 `.env`，至少补齐下面这些字段：

```bash
TELEGRAM_BOT_TOKEN=...
TELEGRAM_WEBHOOK_URL=https://your-domain.com/webhook
TELEGRAM_WEBHOOK_SECRET=...
DATABASE_URL=postgresql://user:pass@localhost:5432/aipaygate
CARD_ENCRYPTION_KEY=<64位hex>
CARD_ISSUER_PROVIDER=mock
CARD_ISSUER_WEBHOOK_SECRET=webhook_verification_secret
```

说明：

- `CARD_ENCRYPTION_KEY` 必须是 32 字节的 hex，也就是 64 个十六进制字符。
- 当前发卡 provider 默认使用 `mock`。
- 当前充值监听也还是 mock TRC20 provider，方便先把业务链路跑通。

### 3. 生成 Prisma Client

```bash
npx prisma generate
```

### 4. 准备数据库

当前仓库已经有 schema，但还没有 migration 文件。开发阶段可以先用：

```bash
npx prisma db push
```

### 5. 启动服务

启动 bot/webhook 服务：

```bash
npm run dev
```

另开一个终端启动充值监听 worker：

```bash
npm run worker:deposit
```

## 已实现功能说明

### 1. `/start`

- 首次访问会自动创建 `User` 和 `Wallet`
- 返回欢迎信息与主菜单
- 主菜单里已经接好“开新卡”和“充值 USDT”的入口

### 2. `/newcard`

当前已经支持最小开卡流程：

1. 选择卡片场景
2. 展示 BIN、成功率、开卡费、MCC 白名单
3. 确认开卡
4. 调用 `MockCardIssuer`
5. 卡信息加密后写入数据库
6. 返回掩码卡号与账单地址

### 3. `/deposit`

当前行为：

1. 选择充值网络
2. TRC20 路径会自动为钱包分配充值地址
3. 返回充值说明、最小金额、手续费、确认数要求
4. 由 `depositMonitor.worker.ts` 轮询充值记录并更新余额

### 4. 发卡交易 webhook

已实现接口：

```text
POST /webhooks/card-issuer
```

当前行为：

1. 校验签名头
2. 根据 `externalCardId` 找卡
3. upsert 交易记录
4. 更新卡余额
5. 推送 Telegram 消费通知
6. 若用户来自推荐关系，则写入返佣记录

## 如何测试

## 一、基础编译检查

```bash
npm run typecheck
```

预期：无 TypeScript 错误。

## 二、数据库准备

先确保 PostgreSQL 可用，然后执行：

```bash
npx prisma db push
```

如果你想查看数据，可以再开：

```bash
npx prisma studio
```

## 三、测试 `/start` 自动注册

前提：

- bot 服务已启动
- Telegram webhook 已正确指向你的 `/webhook`

操作：

1. 在 Telegram 里给 bot 发送 `/start`
2. 打开 Prisma Studio，确认 `User` 和 `Wallet` 已自动创建

你应该看到：

- `user.telegramId` 已写入
- 对应 `wallet` 已创建

## 四、测试 `/newcard` 开卡流程

先给测试用户钱包加一点余额，否则开卡会被余额不足拦住。

可以在数据库里手动更新测试用户的钱包余额，例如：

```sql
update "Wallet"
set "balanceUsd" = 20
where "userId" = '<YOUR_USER_ID>';
```

然后在 Telegram 中：

1. 发送 `/newcard`
2. 选择任意场景
3. 点击确认开卡

验证点：

- `Card` 表新增一条记录
- `encryptedCardNumber` 和 `encryptedCvv` 已写入
- `Wallet.balanceUsd` 被扣除开卡费

## 五、测试 `/deposit` 地址分配

在 Telegram 中发送：

```text
/deposit
```

选择 `TRC20` 后，验证：

- `Wallet.depositAddressTrc20` 已生成
- bot 返回充值说明

## 六、测试 mock TRC20 充值入账

这个仓库已经提供了一个本地模拟脚本：

```bash
npm run simulate:deposit -- <USER_ID> [AMOUNT]
```

示例：

```bash
npm run simulate:deposit -- 123e4567-e89b-12d3-a456-426614174000 50
```

脚本会：

1. 确保该用户已有 TRC20 充值地址
2. 注入一笔 mock 充值交易
3. 跑一次“检测到充值”
4. 再把确认数提升到达标值
5. 再跑一次“确认到账”

验证点：

- `Deposit` 表新增记录
- `Deposit.status` 变为 `CONFIRMED`
- `Wallet.balanceUsd` 增加净额
- `Wallet.balanceUsdt` 增加充值毛额

## 七、测试发卡交易 webhook

前提：

- 数据库里已经有一张卡
- 该卡的 `externalCardId` 是有效值

本地可以直接用 `curl` 调用：

```bash
curl -X POST http://127.0.0.1:3000/webhooks/card-issuer \
  -H "Content-Type: application/json" \
  -H "x-card-issuer-signature: webhook_verification_secret" \
  -d '{
    "transactionId": "tx_001",
    "cardId": "mock_123456789",
    "type": "authorization",
    "amount": 20,
    "currency": "USD",
    "merchantName": "OPENAI *CHATGPTPLUS",
    "merchantMcc": "5734",
    "status": "approved",
    "availableBalance": 30
  }'
```

验证点：

- `Transaction` 表新增或更新记录
- `Card.balanceUsd` 同步更新
- bot 向对应 Telegram 用户推送消费提醒

如果想测试结算返佣，把 `status` 改成 `settled`，并确保该用户 `referredBy` 不为空。

## 八、健康检查

```bash
curl http://127.0.0.1:3000/health
```

预期返回：

```json
{"ok":true}
```

## 当前实现的几个注意点

- TRC20 充值监听当前是 mock provider，不会真的去链上查 TronGrid。
- `simulate-deposit.ts` 是本地开发辅助脚本，不是生产功能。
- webhook 签名校验当前是“请求头值等于共享密钥”的最小实现，后续应改成 HMAC 验签。
- 推荐返佣目前只做了最小入库，查询与展示还没完成。
- 还没有自动化测试，当前测试方式以手工验证和数据库检查为主。

## 常用命令

```bash
npm run dev
npm run worker:deposit
npm run typecheck
npx prisma generate
npx prisma db push
npx prisma studio
npm run simulate:deposit -- <USER_ID> 50
```
