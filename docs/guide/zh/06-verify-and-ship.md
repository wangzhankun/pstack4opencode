# 06 验证与交付

下载按钮显示“成功”，文件里仍可能少一行。开始实现前，把验收条件写到下载之后。

![上游插图。测试人员记录原型机在真实试飞中的表现。](../images/verification.jpg)

## 核对真实产物

```text
/pstack 在本地测试环境打开订单页。用 A、B、C 三条样例，分别正常导出和在第二页超时一次后重试。保存两份下载文件，用 CSV 解析器核对表头、顺序、订单号和备注字段。给出文件路径和可重跑的命令。
```

假设样例用 UTF-8 编码，列名为 `order_id` 和 `note`，订单 B 的备注含换行。可以在下载目录执行下面的检查。先把两个文件分别命名为 `normal.csv` 和 `retry.csv`。

```bash
python3 - <<'PY'
import csv

for name in ('normal.csv', 'retry.csv'):
    with open(name, encoding='utf-8-sig', newline='') as source:
        rows = list(csv.reader(source))
    expected = [['order_id', 'note'], ['A', ''], ['B', '第一行\n第二行'], ['C', '']]
    if rows != expected:
        raise SystemExit(f'{name} 内容不符，实际为 {rows!r}')
    print(name, '通过')
PY
```

两份文件应各输出一行“通过”。即使它们都漏掉 C，和固定预期逐项比较也能发现。只用合成数据演示，避免把真实客户信息写入日志。若会话不能操作浏览器，报告应单独列出已验证的接口和仍未验证的下载操作。

涉及样式时，用[视觉对比流程](../../../skills/poteto-mode/playbooks/visual-parity.md)固定窗口、字体和基准截图。担心修复影响另一个入口时，用 `@pstack-blast-radius` 找到依赖同一写入器的调用方并实际运行。

## 判断提速是否可信

```text
@pstack-benchmark-checklist 核查“导出快了 30%”这个说法。计时从发出请求到文件写完。检查两边的构建参数、样例、错误数和实际写出的记录数。给出各轮耗时和瓶颈证据。
```

读[检查清单](../../../skills/benchmark-checklist/SKILL.md)时尤其注意三点。

1. 两个版本用相同的生产设置和数据量，交替运行，每边至少五次。报告中位数和范围。把额外的性能采样与计时分开。
2. 确认异步写入已结束，文件可以解析。请求提前报错也会让计时缩短。
3. 把局部耗时放回完整流程。如果转义只占总时间的一小部分，单改转义就声称总时间大幅下降，需要重新核对计时边界。波动盖过差距时，报告未测出差异。

## 让下一次验证可以重跑

```text
@pstack-create-verification-skill 为订单后台创建项目验证技能。复用现有浏览器测试，记录怎样启动、检查服务、下载样例、保存证据和清理。实际跑一次，确认清理后两份 CSV 还在。
```

[生成器](../../../skills/create-verification-skill/SKILL.md) 将步骤写入 `.opencode/skills/verify-<app>/SKILL.md`，在 `features/README.md` 索引各功能。下次按生成目录的实际名字选择项目技能。调整页面或启动命令后，用 `@pstack-maintain-verification-skill` 对照源码和真实操作检查覆盖范围。应用出现回归时保留失败证据，不能把错误输出改成预期。

## 检查难以稳定复现的事件顺序

```text
@pstack-create-formal-verification-skill 检查同一导出任务的两个执行者是否可能同时提交结果。把续租失败、超时和晚到的完成通知纳入范围。列出模型的界限，给一个检查能抓住的反例。
```

[形式化验证技能](../../../skills/create-formal-verification-skill/SKILL.md) 记录受检代码和对应提交。用 `@pstack-statechart` 查看 TLA+ 模型的状态图和违反规则的路径，再把每一步放回真实程序验证。有限模型通过只说明所列范围内没找到反例。已有 Lean 4 证明时也可查看依赖和未证明的步骤。工具要求见 [statechart](../../../skills/statechart/SKILL.md)。改动租约逻辑后，用 `@pstack-maintain-formal-verification-skill` 检查模型是否仍反映代码。

## 分开授权发布操作

本地任务可以止于已验证的差异。准备发布时再发出具体请求。下面两条分别用于[创建 PR](../../../skills/poteto-mode/playbooks/opening-a-pr.md) 和[查看已有 PR](../../../skills/poteto-mode/playbooks/babysit.md)。

```text
/pstack 将当前分支的导出修复推送到 origin，向 main 创建可评审的 PR。正文写明复现条件、修复和验证结果。不要合并。
```

```text
/pstack 只查一次 PR #42 的状态。列出当前提交、冲突、未解决的评审意见和 CI 结果。不要评论、推送或合并。
```

在 GitHub 上，没有 Bun 时可用 `gh pr checks 42 --watch` 等 CI。它不会替你核对评审讨论和提交是否变化。若要持续处理失败，明确允许哪些修复和推送。合并一组有依赖的 PR 时，另行授权[交付流程](../../../skills/poteto-mode/playbooks/shipping.md)。它从最底层开始核对独立验证结果，遇到缺口就停下。进入合并队列后仍要确认最终目标分支和实际合并状态。

[目录](README.md) · [下一章　无人值守与恢复](07-overnight.md)
