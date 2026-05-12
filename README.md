<p align="center">
  <h1 align="center">🤖 IndustrialAgent — Agent层</h1>
  <p align="center">
    <strong>自然语言 → 工程蓝图生成引擎</strong><br/>
    <em>LLM多轮对话 + Schema约束 + 蓝图生成 + 校验修复</em>
  </p>
  <p align="center">
    <img src="https://img.shields.io/badge/Node.js-18+-green" />
    <img src="https://img.shields.io/badge/License-Apache%202.0-blue" />
    <img src="https://img.shields.io/badge/Part%20of-IndustrialAgent-blue" />
  </p>
</p>

---

## 这是什么？

IndustrialAgent Agent层是整个平台的智能核心——通过自然语言对话理解工业需求，生成结构化的工程蓝图。

```
用户："包装线称重监控，三个称台，Modbus TCP，IP 192.168.11.101:502"
  ↓ 多轮对话
draft（结构化需求草稿）
  ↓ 蓝图生成
blueprint JSON（设备+流程+页面+变量）
  ↓ 项目生成
可加载到平台的项目文件
```

## 架构

```
app/src/
├── server.js              # HTTP 入口 + 路由
├── config.js              # 配置加载
├── llm/
│   └── client.js          # OpenAI兼容的LLM调用客户端
└── core/
    ├── orchestrator.js    # 核心编排：对话→蓝图→项目
    ├── prompts.js         # Prompt模板（注入Schema上下文）
    ├── schema-catalog.js  # Schema目录递归加载
    ├── registries.js      # 从Schema提取设备/节点/组件类型
    ├── project-contract.js # 数据结构定义（draft/blueprint/project）
    ├── project-writer.js  # 蓝图→文件写入 + Schema校验
    └── project-layout.js  # 输出目录规范
```

## 工作流程

### 1. 多轮对话（handleChatTurn）
- 用户输入需求描述
- LLM 根据 Schema 上下文提取结构化信息
- 渐进构建 draft（设备/流程/页面/变量）
- 当信息充分时标记 `readyForBlueprint`

### 2. 蓝图生成（buildBlueprint）
- 将 draft 转为 blueprint JSON
- 包含完整的设备配置、流程定义、页面布局、变量声明
- 温度参数 0.1，确保输出稳定

### 3. 项目生成（buildProjectFiles）
- 蓝图 → 平台可加载的项目文件
- 包含 Schema 校验和自动修复
- 失败时可带错误上下文重试

## Schema约束

所有生成都受 JSON Schema（Draft 07）约束，Schema 位于 `inputs/schema/`，共44个文件：

```
inputs/schema/
├── devices/                # 设备协议定义（5种协议）
│   ├── device_base.json    #   设备基础属性
│   ├── modbus_tcp.json     #   Modbus TCP
│   ├── mqtt.json           #   MQTT
│   ├── tcp.json            #   TCP Socket
│   ├── http.json           #   HTTP REST
│   └── ttl.json            #   TTL Serial
├── nodes/                  # 流程节点定义（3类15种）
│   ├── common/             #   通用节点：start, end, condition, compute, delay, mock_value, value_bind
│   ├── device/             #   设备节点：modbus_tcp_read/write, tcp_read/write, ttl_read/write
│   └── flow/               #   流程节点：call_flow, trigger_flow
├── frontends/              # UI组件定义
├── page/                   # 页面结构 + 组件列表
├── variables/              # 变量类型定义
└── projects/               # 项目级 Schema（设备/流程/页面/变量的项目结构）
```

LLM 的 system prompt 会动态注入：
- 允许的设备协议列表
- 允许的节点类型列表
- 允许的UI组件类型列表
- 数据结构约束

## 快速开始

```bash
# 安装依赖
npm install

# 配置LLM（复制示例并填入API Key）
cp app/config/llm.example.json app/config/llm.json
# 编辑 app/config/llm.json

# 启动
npm start

# 打开浏览器
# http://127.0.0.1:3000
```

## LLM配置

支持多种LLM提供商：

```json
{
  "activeProvider": "deepseek",
  "providers": {
    "deepseek": {
      "type": "openai-compatible",
      "baseUrl": "https://api.deepseek.com/v1",
      "apiKey": "your-key-here",
      "model": "deepseek-v4-pro"
    }
  }
}
```

支持的提供商：`deepseek`、`openai`、`glm`、`custom`（任何OpenAI兼容端点）

每个阶段可用不同模型：
- `analysisModel` — 对话分析
- `blueprintModel` — 蓝图生成
- `generationModel` — 项目文件生成

## 相关仓库

| 仓库 | 说明 |
|------|------|
| [industrial-agent](../industrial-agent) | 总仓库（文档+Schema+示例） |
| [industrial-agent-engine](../industrial-agent-engine) | Harness层（后端执行引擎） |
| [industrial-agent-studio](../industrial-agent-studio) | 交互层（前端可视化） |

## License

Apache License 2.0
