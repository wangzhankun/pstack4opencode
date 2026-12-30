# 08 工程原则速查

在已有上下文的会话里，点出哪项决定需要重看，附上相应原则和你想看到的证据。比如两次修改重试次数都没能消除重复行，可以这样说。

```text
@pstack-principle-attack-the-premise 两次修复都假定接口返回了重复记录。先比较接口响应和写入器收到的订单号，确认这个前提再改。
```

下表保留 [poteto-mode](../../../skills/poteto-mode/SKILL.md) 使用的英文名。链接指向各项技能原文。也可以直接在原会话用中文说出右栏的要求。

## 范围与设计

| 原则 | 可以怎样提醒代理 |
| --- | --- |
| [Laziness Protocol](../../../skills/principle-laziness-protocol/SKILL.md) | 先看看能否删掉第二处重试，暂缓引入通用重试框架。 |
| [Foundational Thinking](../../../skills/principle-foundational-thinking/SKILL.md) | 先定好一条导出进度记录必须有哪些字段。 |
| [Redesign from First Principles](../../../skills/principle-redesign-from-first-principles/SKILL.md) | 假设第一版就支持续传，重新画出最小接口。 |
| [Attack the Premise](../../../skills/principle-attack-the-premise/SKILL.md) | 把两次失败修改共有的假设单独测一遍。 |
| [Subtract Before You Add](../../../skills/principle-subtract-before-you-add/SKILL.md) | 先删掉已停用的写入路径，再加新格式。 |
| [Minimize Reader Load](../../../skills/principle-minimize-reader-load/SKILL.md) | 把游标更新放到读者能同时看到写入结果的地方。 |
| [Outcome-Oriented Execution](../../../skills/principle-outcome-oriented-execution/SKILL.md) | 明确迁移结束时保留哪些接口，计划里写清临时接口何时删除。 |
| [Experience First](../../../skills/principle-experience-first/SKILL.md) | 文件真正可下载时再显示完成。 |
| [Exhaust the Design Space](../../../skills/principle-exhaust-the-design-space/SKILL.md) | 给没有先例的恢复界面做两三个能操作的原型。 |
| [Build the Lever](../../../skills/principle-build-the-lever/SKILL.md) | 把反复手工核对 CSV 的步骤做成一条可重跑的命令。 |

## 接口与状态

| 原则 | 可以怎样提醒代理 |
| --- | --- |
| [Model the Domain](../../../skills/principle-model-the-domain/SKILL.md) | 用任务状态表示等待、写入、完成和取消，列出允许的转换。 |
| [Boundary Discipline](../../../skills/principle-boundary-discipline/SKILL.md) | 在读入请求时校验日期，内部只传已经解析的值。 |
| [Type System Discipline](../../../skills/principle-type-system-discipline/SKILL.md) | 让类型检查拒绝缺少下载地址的成功结果。 |
| [Make Operations Idempotent](../../../skills/principle-make-operations-idempotent/SKILL.md) | 把相同请求提交两次，确认最终只产生一份结果。 |
| [Migrate Callers Then Delete Legacy APIs](../../../skills/principle-migrate-callers-then-delete-legacy-apis/SKILL.md) | 一次迁完所有调用方，搜索确认后移除旧入口。 |
| [Separate Before Serializing Shared State](../../../skills/principle-separate-before-serializing-shared-state/SKILL.md) | 给每个导出任务独立的输出目录，再看是否还需要全局锁。 |

## 验证

| 原则 | 可以怎样提醒代理 |
| --- | --- |
| [Prove It Works](../../../skills/principle-prove-it-works/SKILL.md) | 打开下载文件，列出解析后的订单号。 |
| [Fix Root Causes](../../../skills/principle-fix-root-causes/SKILL.md) | 找到 B 第一次被重复写入的位置，先别在下载时去重。 |
| [Sequence Work into Verifiable Units](../../../skills/principle-sequence-verifiable-units/SKILL.md) | 先交付能失败的样例，再交付让它通过的修复。 |
| [Test Behavior, Not Implementation](../../../skills/principle-test-behavior-not-implementation/SKILL.md) | 断言文件内容，允许内部调整分批次数。 |
| [Explain the Number](../../../skills/principle-explain-the-number/SKILL.md) | 证明计时包含落盘，给出实际写入量和瓶颈位置。 |

## 委派和长期维护

| 原则 | 可以怎样提醒代理 |
| --- | --- |
| [Guard the Context Window](../../../skills/principle-guard-the-context-window/SKILL.md) | 让只读子代理筛日志，主会话保留异常片段和原始位置。 |
| [Never Block on the Human](../../../skills/principle-never-block-on-the-human/SKILL.md) | 授权范围内可撤销的选择先做，说明理由。发布仍按授权执行。 |
| [Encode Lessons in Structure](../../../skills/principle-encode-lessons-in-structure/SKILL.md) | 已经提醒过两次要核对订单号，把检查放进测试。 |

[目录](README.md) · [下一章　定制工作流](09-make-it-yours.md)
