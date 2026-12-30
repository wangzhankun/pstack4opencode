# 09 定制工作流

先判断要保留的是个人偏好、团队规则，还是某个项目的操作步骤。三者的保存位置和验证方法不同。

## 从会话提取个人偏好

```text
@pstack-automate-me 只看本项目近两周与修复缺陷有关的会话。列出我反复要求的验证方式，区分项目限制和个人偏好。先给候选规则，不写文件。
```

[automate-me](../../../skills/automate-me/SKILL.md) 会从已有记录找重复模式。若只想复盘刚才的任务，用 `@pstack-reflect`，并要求每个提议都说明下次会改变哪项决定。确认要保留哪些提议后，再让它修改技能。个人技能通常保存在 `~/.config/opencode/skills/`，也遵循 `XDG_CONFIG_HOME`。共享技能放在项目的 `.opencode/skills/`。

## 把重复提醒变成检查

```text
@pstack-correct 最近三个导出修复都只检查了行数。找出遗漏重复订单的共同原因，给现有测试加一条检查。拿总数相同但漏掉一单的样例证明检查能失败。只改本地测试。
```

[correct](../../../skills/correct/SKILL.md) 适合处理反复出现的错误。若 `AGENTS.md` 里已经积累了很多操作要求，可以用 [no-prose](../../../skills/no-prose/SKILL.md) 找出哪些能交给类型、测试或静态检查。该技能会评估和删改说明。只要建议时，在请求里明确只读范围。

## 给项目写一个专用技能

```text
/pstack 给本项目写一个 export-audit 技能，放在 .opencode/skills/export-audit/。输入为本地合成订单和下载的 CSV。调用项目已有的解析器，报告遗漏、重复和顺序错误。用一个正确样例和一个漏单样例验证。不要推送。
```

按[技能编写流程](../../../skills/poteto-mode/playbooks/authoring-a-skill.md) 检查 `SKILL.md` 开头的 `name`、`description` 和相对路径。项目技能按目录名引用。上例完成后，在输入框选择 `@export-audit`。若任务还涉及启动应用、登录和下载，改用[项目验证技能](06-verify-and-ship.md#让下一次验证可以重跑)。

若想保留原有技能，再为本项目补几条规则，用 [reflect](../../../skills/reflect/SKILL.md) 提议一个独立扩展。例如给 `@pstack-how` 加上输出调用图的要求，可以单独选择 `@pstack-how-local`，原来的调用仍然有效。扩展需要你确认后才会创建。

明确要覆盖原技能时，复制完整目录到 `.opencode/skills/pstack-<name>/`，修正共享文件链接。插件会保留同 ID 的项目版本。以后升级插件时，记得比较本地副本和上游改动。直接编辑安装缓存会让下一次安装丢掉改动。

## 验证技能改动有没有用

```text
/pstack 对 export-audit 的两个版本做盲测。给相同的订单和 CSV，包含重复且总数不变的场景。运行前定好漏报、误报和定位错误行的评分标准。隔离两个目录，让评审只看匿名输出。报告实际覆盖和缺失的独立评审。
```

按[评估流程](../../../skills/poteto-mode/playbooks/eval.md) 隔离历史和候选文件。检查报告能否指出遗漏的 C 和重复的 B。只说“总行数正确”的版本应当失败。若用户文档也需要调整，用 `@pstack-technical-writing` 写一份从输入到核对结果的教程，让同事照着重跑。

只有项目已经提供 webhook 且需要界面时，才用 `@pstack-make-bot-ui`。把发送密钥留在服务端，先用模拟请求验证失败和超时路径。对外发送测试消息需要单独授权。

[目录](README.md) · [下一章　提示词与排错](10-recipes-and-pitfalls.md)
