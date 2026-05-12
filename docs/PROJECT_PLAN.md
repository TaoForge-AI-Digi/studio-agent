# PROJECT_PLAN

## Phase 1: Bootstrap And Documentation

### Step 1.1

- 目标: 建立项目执行文档基线
- 工作内容:
  - 创建 `AGENTS.md`
  - 创建 docs five-pack
  - 明确当前 MVP 范围、边界和后续路线
- Criteria:
  - `AGENTS.md` 存在
  - `docs/PRD.md`
  - `docs/TECH_STACK.md`
  - `docs/PROJECT_PLAN.md`
  - `docs/ARCHITECTURE.md`
  - `docs/PROGRESS.md`
  - 文档内容与当前代码状态一致
- 验证方式:
  - 目录检查
  - 人工审阅文档内容
- 产出物:
  - `AGENTS.md`
  - `docs/*`

## Phase 2: Core MVP Stability

### Step 2.1

- 目标: 稳定主聊天链路
- 工作内容:
  - 保证主页面可见发送状态、成功状态、失败状态
  - 保证 provider 连通测试可用
  - 保证聊天接口可返回结构化摘要
- Criteria:
  - 主页面能显示 AI 请求中状态
  - `/api/providers/test` 可返回明确结果
  - `/api/chat` 可返回 `reply`、`draft`、`preBlueprintSummary`
- 验证方式:
  - `npm start`
  - 浏览器打开 `http://127.0.0.1:3000`
  - 手工测试 provider 与 chat
- 产出物:
  - 稳定的聊天 UI
  - 可运行的 provider 测试链路

### Step 2.2

- 目标: 引入按阶段分流的模型调用
- 工作内容:
  - 为 provider 增加 `analysisModel`
  - 为 provider 增加 `blueprintModel`
  - 为 provider 增加 `generationModel`
  - 将聊天、蓝图、项目生成调用拆分到不同模型
- Criteria:
  - 设置页可编辑三种阶段模型
  - 保存后配置不被错误覆盖
  - `chat`、`blueprint`、`generate` 分别使用对应模型
- 验证方式:
  - 检查 `app/config/llm.json`
  - 调用 `/api/providers/save`
  - 手工验证阶段模型保存后不回退
- 产出物:
  - 分阶段模型路由能力

### Step 2.3

- 目标: 让项目生成结果贴近 repo-local schema
- 工作内容:
  - 继续收紧 `project-contract`
  - 继续收紧 `prompts`
  - 减少 writer 中的兼容映射
- Criteria:
  - 生成结果更接近真实 schema
  - flow/frontend/device/variable 字段映射更少依赖兜底逻辑
- 验证方式:
  - 对多个输入场景生成 blueprint 和项目
  - 对比 `inputs/schema` 结构
- 产出物:
  - 更贴近真实 schema 的中间模型

## Phase 3: Validation Hardening

### Step 3.1

- 目标: 强制 flow 节点合法
- 工作内容:
  - 校验 `nodeId` 必须存在
  - 校验 `nodeId` 必须来自 `inputs/schema/nodes`
  - 校验节点对象及 `config` 满足实现类 schema
- Criteria:
  - 缺 `nodeId` 时生成失败
  - 非法 `nodeId` 时生成失败
  - 缺必填 config 字段时生成失败
- 验证方式:
  - 运行本地 Node 校验脚本
  - 调用 `/api/generate` 观察报错
- 产出物:
  - flow 节点强校验逻辑

### Step 3.2

- 目标: 为生成失败加入自动修复重试
- 工作内容:
  - 当项目生成失败时，将校验错误回喂生成模型
  - 自动重试固定次数
  - 成功后再真正写入项目目录
- Criteria:
  - `/api/generate` 不再一次失败即结束
  - 验证错误可进入下一轮修复生成
  - 超过上限时返回明确失败信息
- 验证方式:
  - 构造缺失 `variableName` 等典型错误
  - 观察自动重试行为
- 产出物:
  - 自动修复重试链路

### Step 3.3

- 目标: 扩展到其他实体的 schema 校验
- 工作内容:
  - 为 device/frontend/variable/project 增加程序侧校验
  - 统一错误格式
- Criteria:
  - 各实体生成不合法时可返回定位明确的错误
- 验证方式:
  - 构造合法/非法样例
  - 执行生成并核对错误路径
- 产出物:
  - 更完整的生成前校验层

## Phase 4: Usability And Demo Readiness

### Step 4.1

- 目标: 提升生成错误可读性
- 工作内容:
  - 前端展示字段级校验错误
  - 为 session 和输出面板增加更清晰的状态信息
- Criteria:
  - 用户能从 UI 直接看懂失败原因
- 验证方式:
  - 前端手工测试
- 产出物:
  - 更清晰的错误展示

### Step 4.2

- 目标: 形成可复现 demo 测试脚本
- 工作内容:
  - 固定输入案例
  - 固定预期 blueprint 结构
  - 固定预期项目目录结构
- Criteria:
  - 可以重复验证同一条主链路
- 验证方式:
  - 执行标准对话脚本
- 产出物:
  - demo 测试脚本
