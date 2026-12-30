# 在 OpenCode 中使用 Benny

Benny 是可选的 Slack 问题处理流程。`benny-triage` 分析报告、查重并拟写一条原线程回复。`benny-reproduce` 核对分诊身份，检查是否已有修复，再通过真实界面复现。安装 pstack 不会注册这三个 `SKILL.md`，也不会启动任务、连接 Slack 或创建工单。

## 安装到目标仓库

1. 在 OpenCode 中打开目标仓库。把下面的路径换成 pstack 安装目录和目标仓库的绝对路径。

   ```text
   读取 /path/to/pstack4opencode/automations/benny/FOR_AGENTS.md。
   在 /path/to/project 预览并执行 Benny 本地安装。保留已有文件，遇到冲突先显示差异。
   保持 dry_run，禁止联网、提交、创建自动化和外部写入。
   ```

2. 检查 `.opencode/automations/benny/` 中的流程文件。也可以按 [安装说明](FOR_AGENTS.md) 运行 Node.js 预览脚本。只有加上 `--apply` 才会复制文件。
3. 在 `.opencode/benny/` 编辑 `configuration.yaml` 和 `feature-map.md`。可选的路由表参考 [routing.example.md](skills/triage-issue-reports/references/routing.example.md)。更新流程时保留这些文件。凭据只交给集成的密钥管理器。

## 离线试跑

保留示例配置的 `dry_run: true`。在目标仓库的 OpenCode 会话中粘贴下面的请求与 JSON。示例只用虚构数据，无需 Slack 账号。

```text
只做离线 dry-run。读取 .opencode/automations/benny/templates/triage-automation-prompt.md，
使用下面的 trigger 和 fixture，返回拟回复与工单处理建议。禁止调用外部工具。
```

```json
{
  "trigger": {"source_channel_id":"CDEMO123","ts":"1730000000.000001","thread_ts":""},
  "fixture": {
    "root": {"type":"message","channel":"CDEMO123","ts":"1730000000.000001","user":"UREPORT1","text":"点击保存后提示成功，重新打开却仍是旧标题。"},
    "replies": [],
    "tracker_matches": []
  }
}
```

预期得到以 `[benny:bug]` 结尾的草稿。缺少真实链接、权限和查重证据时不建单。将模板名换成 `reproduce-automation-prompt.md`，并把 `replies` 换成下面的数组，再试跑一次。

```json
[{"user":"UDEMO123","thread_ts":"1730000000.000001","ts":"1730000001.000002","text":"[benny:bug]"}]
```

预期只列出复现计划和缺少的证据。改成其他用户、其他线程或 `[benny:other]` 后应停止。试跑不会打开应用，也不能证明问题已经复现。

## 手动触发与集成

按[设置流程](skills/setup-benny/SKILL.md)核对项目级 pstack、Slack、工单系统、测试环境和权限。把示例频道和身份替换成真实值。手动运行时使用上面的模板路径和 `trigger`，移除 `fixture`，填入原始顶层消息的频道和字符串时间戳。先分诊，再用同一个 `trigger` 运行复现流程。

需要实时事件时，按设置流程检查 MCP 服务是否支持推送，并审阅两个任务的事件映射和权限。没有推送时保持手动触发。只有在明确授权后才可创建或更新任务。`dry_run: false` 本身不会授权发消息、修改工单、推送代码或创建草稿 PR。停用时暂停两个任务并恢复 `dry_run: true`。
