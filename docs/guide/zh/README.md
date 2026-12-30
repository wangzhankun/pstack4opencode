# OpenCode 版 pstack 使用指南

在目标项目里打开 OpenCode，描述你希望用户看到的结果，再给一个能判断成败的例子。第一次可以只做调查。

```text
/pstack 客服说导出的订单有重复行。只读调查一次导出从点击到下载的全过程。找出哪里可能重试，列出能区分这些原因的证据。先别改代码。
```

下面用同一个案例演示怎样从这条反馈走到回归测试。示例中的订单号、文件名和命令都是假设的项目数据。换成你项目里的实际值后，逐条发送需要的提示词。

## 按任务查找

| 你想做什么 | 从这里开始 |
| --- | --- |
| 确认插件已加载，了解模型继承 | [01 安装和第一次运行](01-setup.md) |
| 说清验收条件，控制执行范围 | [02 用主命令选择流程](02-poteto-mode.md) |
| 查调用链、设计理由或上次进度 | [03 读懂现有代码](03-understand.md) |
| 比方案、分工或找反例 | [04 设计与评审](04-design.md) |
| 复现缺陷、加功能、重构或提速 | [05 实现与清理](05-build-and-clean.md) |
| 检查真实产物、评估性能或跟进 PR | [06 验证与交付](06-verify-and-ship.md) |
| 离开前设定停止条件，回来后检查记录 | [07 无人值守与恢复](07-overnight.md) |
| 用一句话纠正工作方向 | [08 工程原则速查](08-principles.md) |
| 编写项目技能，把重复提醒变成检查 | [09 定制工作流](09-make-it-yours.md) |
| 直接找提示词，排查常见问题 | [10 提示词与排错](10-recipes-and-pitfalls.md) |

## 从上游指南切换到 OpenCode

本指南按 [Lauren Tan 的英文原版](../README.md) 编排。原文和插图保留上游命令名。在 OpenCode 中用 `/pstack` 选择流程，用 `/pstack-help` 咨询用法，用 `/pstack-setup` 配置可选的模型偏好。单独使用技能时，在输入框里用 `@` 选择带 `pstack-` 前缀的技能，例如 `@pstack-how`。流程文件由主命令读取，不能当作斜杠命令输入。

英文版引用的 [Claude Code 适配说明](https://github.com/cursor/plugins/blob/af458a9b16b38f5777f6961c27cd628910380dfa/pstack/docs/harness/claude-code.md) 保存在上游仓库。这个插件的权限、委派和历史记录规则见 [OPENCODE.md](../../../OPENCODE.md)。需要处理 Slack 工单时，参阅 [OpenCode 版 Benny](../../../automations/benny/README.md) 和[本地安装说明](../../../automations/benny/FOR_AGENTS.md)。

不确定从哪章开始时，可以直接问。

```text
/pstack-help 我手上只有一份导出时的 CPU 采样文件。应该选哪个流程？给我本地指南的章节和一条可以复制的请求，先不执行。
```
