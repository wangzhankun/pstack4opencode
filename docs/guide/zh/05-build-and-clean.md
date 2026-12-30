# 05 实现与清理

## 修复能复现的缺陷

```text
/pstack 订单导出在写完第一页后超时，重试会多写一行 B。用本地样例复现，定位第一次重复写入的位置。修复后重跑原步骤，保留正常导出的对照结果。不推送。
```

[修复流程](../../../skills/poteto-mode/playbooks/bug-fix.md) 先把故障复现出来。若能在现有测试里控制重试时机，可以明确要求[先写失败测试](../../../skills/tdd/SKILL.md)。

```text
@pstack-tdd 让测试在第一页写完后只超时一次。解析最终 CSV，断言订单号依次为 A、B、C。先确认失败来自重复的 B，再修复并重跑。别断言内部函数调用次数。
```

如果第一次运行失败是因为缺少测试数据，先补齐数据再看断言。若只有真实下载能触发故障，保留下载步骤、脱敏文件和解析命令作为回归检查。

## 加功能和重构分别怎样验收

给[新功能](../../../skills/poteto-mode/playbooks/feature.md)一个新行为和一个必须保留的旧行为。

```text
/pstack 给导出命令加可选的 --since 日期参数。包含指定日期当天零点的订单，沿用项目时区。不传参数时，用固定样例比较新旧 CSV 的每一个字节。
```

做[重构](../../../skills/poteto-mode/playbooks/refactoring.md)时先保存基线。把容易忽略的错误路径也列进去。

```text
/pstack 把 CSV 转义集中到一个模块。改前保存空字段、双引号、字段内换行的输出，以及目录不可写时的退出码。改完逐项比较，行为保持一致。
```

若项目用 TypeScript，可以单独指定 `@pstack-typescript-best-practices` 检查输入边界和状态类型。例如，完成状态必须有下载路径，失败状态必须有错误原因。

## 先选对性能任务

| 已有线索 | 可以直接发送的请求 |
| --- | --- |
| [运行中的进程](../../../skills/poteto-mode/playbooks/runtime-forensics.md) | `/pstack 每次取消导出后进程仍占用一个核心。观察本地进程，找出取消后还在运行的任务。只诊断。` |
| [已有采样文件](../../../skills/poteto-mode/playbooks/trace-forensics.md) | `/pstack 分析 export.cpuprofile，把最耗时的栈帧对应到源码。说明采样没覆盖什么。先别改。` |
| [一次性能回退](../../../skills/poteto-mode/playbooks/perf-issue.md) | `/pstack 同一份十万行样例在当前分支导出变慢。和 main 交替测量，找出瓶颈再修复。核对完整输出。` |
| [持续优化一个指标](../../../skills/poteto-mode/playbooks/hillclimb.md) | `/pstack 固定十万行样例和计时命令，目标是耗时中位数降低 20%，至少尝试五轮。每轮只改一处。记录保留或撤销的原因，不能丢行。` |

最后一行的数字是任务目标。要判断实际收益，先[检查测量方法](06-verify-and-ship.md#判断提速是否可信)。

## 提交前检查差异

```text
/pstack 复查本次导出修改。移除临时日志和已无调用方的兼容路径。保留原有许可证与外部格式约束。重跑导出样例，只展示本地差异。
```

`@pstack-no-comments` 会调用 [pstack-comment-sicko](../../../agents/comment-sicko.md) 审查注释和变通代码，后续可能修改文件。需要纯审查时要说明只报告。提交说明与 PR 正文可以交给 `@pstack-unslop` 精简，保留触发条件、用户影响和验证命令。

[目录](README.md) · [下一章　验证与交付](06-verify-and-ship.md)
