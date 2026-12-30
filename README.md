# Pstack for OpenCode

将 Lauren Tan 的 [pstack](https://github.com/cursor/plugins/tree/3f7f415a493a0d5d42c8a178469f0146e8e7f6a1/pstack) 工程工作流移植到 OpenCode V2。实现参考 [Pstack for Codex](https://github.com/wangzhankun/pstack4codex)，包含 **60 个技能、22 个任务流程和 2 个子代理角色**。

插件只负责注册原生技能、子代理和命令。技能正文、playbooks、references 与辅助脚本仍按原目录保存。上游版本和移植基线见 [UPSTREAM.md](UPSTREAM.md)，许可证见 [LICENSE](LICENSE)。

[OpenCode 中文指南](docs/guide/zh/README.md) 涵盖安装、任务路由、验证、交付和无人值守执行。也可以用 `/pstack-help` 查询具体步骤。[英文原版](docs/guide/README.md) 保留了官方的 Cursor 示例，平台命令以中文版为准。

[Benny](automations/benny/README.md) 是可选的问题分诊和复现流程，默认不加载。先用示例离线试跑，再按需接入 Slack、工单系统和测试环境。

## 环境要求

- 使用支持 V2 插件 API 的 OpenCode。安装集成测试覆盖 **2.6.7** 和 **2.7.0**。
- GitHub 在线安装需要 Git 和网络访问。
- 正常安装和加载不需要 Bun。辅助脚本按工作流使用 Node.js、Bun、Python 3、GitHub CLI、TLA+ 或 Lean。

## 从 GitHub 安装

```bash
opencode plugin add github:wangzhankun/pstack4opencode
opencode plugin list
```

如果仓库已发布到其他账号或 fork，请替换 `wangzhankun/pstack4opencode`。安装后 OpenCode 会加载插件；客户端若未立即显示新命令，可执行 `/reload`。

### 更新与卸载

```bash
# 检查并更新所有可更新的包插件
opencode plugin update

# 卸载，使用安装时的完整 package specifier
opencode plugin remove github:wangzhankun/pstack4opencode
```

需要跟随 `main` 分支自动检查更新时，可在安装地址后加 `#main`。不带分支的 Git 安装保持在安装时解析的版本，适合希望手动控制更新的场景。

## 快速开始

在目标项目里运行主命令：

```text
/pstack 列表滚动后偶尔重复加载。先复现，再修复并用回归测试验证。
```

也可以用 OpenCode 原生技能引用：

```text
@pstack-poteto-mode 为当前任务选择合适的工作流，并给出验证证据。
```

其他常用示例：

```text
@pstack-interrogate 审查当前分支，只报告能用命令复现的问题。
@pstack-arena 比较两种缓存失效方案，分别验证并说明取舍。
@pstack-swarm 并行审查这些独立模块，最后汇总证据。
@pstack-recall 总结这个项目近一周的进展和未完成事项。
/pstack-help 怎样选择适合性能排查的工作流？
```

## 入口与命名

| 类型 | 名称 | 用途 |
| --- | --- | --- |
| 命令 | `/pstack` | 通过 poteto-mode 路由工程任务 |
| 命令 | `/pstack-help` | 工作流选择、用法和故障排查 |
| 命令 | `/pstack-setup` | 配置可选的子代理模型偏好 |
| 子代理 | `pstack-poteto-agent` | 执行有明确边界的 pstack 工作流 |
| 子代理 | `pstack-comment-sicko` | 审查无效注释和临时代码 |

所有技能 ID 都带 `pstack-` 前缀。例如上游 `why` 对应 `@pstack-why`，避免与项目中的通用技能重名。技能文件目录仍保留原名称。

除 `setup-pstack` 外，移植技能默认保持显式调用，不会仅因描述匹配就自动加载。显式调用的技能仍可由 poteto-mode 和其他工作流按 ID 加载。

需要定制时，把完整技能目录复制为项目的 `.opencode/skills/pstack-<name>/`，并修正共享资源链接。插件会保留这个同 ID 的项目版本，不用插件缓存覆盖它。

## 模型偏好

默认继承当前会话模型，不需要配置。`/pstack-setup` 可以按角色保存模型偏好，配置文件位于 OpenCode 全局配置目录：

```text
~/.config/opencode/pstack-models.json
```

设置 `XDG_CONFIG_HOME` 时按该目录定位。模型使用 `provider/model` 或 `provider/model#variant` 格式：

```json
{
  "feature": { "model": "anthropic/claude-sonnet-5-5#high" },
  "arena runners": [
    { "model": "provider/model-a#high" },
    { "model": "provider/model-b#high" }
  ]
}
```

也可以把 `variant` 作为独立字段，但它必须与 `model` 同时出现，并与模型字符串中已有的 `#variant` 一致。这些设置只在当前子代理工具支持模型选择且目标模型可用时生效。多模型评审会记录实际模型；环境只提供一个模型时不会声称完成了多模型比较。

角色优先级见 [OpenCode 委派规则](OPENCODE.md#delegation)。机械修改使用 `swarm workers`，涉及设计取舍的重构使用 `refactoring`。未配置的角色继承父会话设置。

在目标项目目录中运行校验器。把下方路径替换为插件实际安装路径。需要 Node.js 22.18 或更高版本及已加载项目的 OpenCode 服务。

```bash
node /path/to/pstack4opencode/skills/setup-pstack/scripts/check-models.mjs
```

校验器只读取配置和当前项目的模型目录。输出中的 `null` 表示继承。也可在命令末尾传入候选 JSON 文件路径，在替换现有配置前检查角色、模型及推理选项。

## 执行规则与依赖

所有工作流共享 [OPENCODE.md](OPENCODE.md) 中的权限、子代理、历史会话和验证规则。

- 子代理在后台运行，主会话等待结果、审核报告并验证合并后的工作。
- 并行写任务使用独立 worktree 或互不重叠的输出目录。
- 历史恢复先用 OpenCode CLI 筛选会话，再用消息 API 读取相关正文。`--sanitize` 会隐藏正文，仅适合分享脱敏诊断信息。
- 长任务用[持久化检查点](skills/poteto-mode/references/checkpoint.md)保存任务范围、分支和决策记录。默认目录为 `${XDG_STATE_HOME:-$HOME/.local/state}/pstack/runs`，恢复后重新确认当前权限。
- PR 监控脚本使用 Bun 和 GitHub CLI，依赖随插件安装。没有 Bun 时，用 `gh pr checks <pr>` 查看一次状态，加 `--watch` 等待 CI。
- worktree 审计需要 Bash、Python 3、OpenCode CLI 和 `origin` 或 `gh`。记录缺失、解析失败或达到查询条数上限时，PR 显示 `unknown` 或最近会话显示 `-`。这类工作树不会标为 `safe`。删除前仍须检查实际使用情况。
- statechart 的形式化验证运行时见 [技能说明](skills/statechart/SKILL.md)。

## 上游更新

[Sync pstack](.github/workflows/sync-pstack.yml) 每周一北京时间 09:00 检查一次，支持手动运行。只有相关文件变化时才创建更新 PR，人工审核后合并。执行 `npm run sync:upstream` 可在本地只读预览。来源、冲突处理和验证方式见[同步说明](UPSTREAM.md)。

## 本地开发

需要 Node.js 22.18 或更新版本：

```bash
npm ci
npm run check
```

`npm run check` 包括：

1. 60 个技能、22 个 playbooks、2 个角色和命令目标的结构校验，以及指南链接、锚点、指令和 README 数量检查。
2. Markdown 相对链接、技能引用、可执行位和 Codex 遗留检查。
3. TypeScript 类型检查。
4. Node 内置测试，包括模型配置、安装目录启动、工作树审计和 [22 个工作流场景](test/playbooks.md) 的完整性检查。Windows 跳过依赖 POSIX Bash 的审计测试。场景检查不执行模型任务。

在 Linux 上安装 OpenCode 和 Python 3 后，可运行 `npm run test:opencode`。它会打包插件，在临时目录中安装并启动独立服务，验证注册、命令参数、会话消息、配置重载及项目覆盖。测试使用不存在的模型占位符，只检查命令进入会话时保存的内容，不生成模型回复。首次安装依赖需要网络。

在 OpenCode 项目中使用当前检出：

```jsonc
{
  "$schema": "https://opencode.ai/config.json",
  "plugins": ["/absolute/path/to/pstack4opencode"]
}
```

上游辅助工具拥有自己的依赖和测试入口：

```bash
# PR watcher，需要 Bun
cd skills/poteto-mode/scripts
npm install
npm test
npm run typecheck

# statechart 的 Node 测试；部分 live 测试另有运行时要求
cd skills/statechart/scripts
npm install
npm test
```

## 故障排查

先运行：

```bash
opencode plugin list
opencode plugin check
```

然后在 OpenCode 中执行 `/pstack-help`，说明安装状态、实际提示词和缺失的工具。配置或插件变更通常会自动加载，无需重启服务；需要强制重新加载时使用 `/reload`。
