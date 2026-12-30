# Upstream provenance

pstack4opencode adapts Lauren Tan's pstack engineering skills for OpenCode V2.

The initial import follows the Pstack for Codex port by wangzhankun:

- Upstream pstack version: `0.15.51`
- Reference repository: https://github.com/wangzhankun/pstack4codex
- Reference commit: `b0698d2cc8fba71dd44a0c10321bf4b01b469c60`
- Original pstack source: https://github.com/cursor/plugins/tree/3f7f415a493a0d5d42c8a178469f0146e8e7f6a1/pstack
- License: MIT; see `LICENSE`.

The OpenCode plugin loader, command and agent registration, platform execution rules, and tests are part of this adaptation. The initial import above is historical. [upstream.json](upstream.json) records the current source snapshots, including the Codex reference for checkpoints, sandbox execution and Reflect extensions.

## 每周同步

[Sync pstack](.github/workflows/sync-pstack.yml) 按 UTC 每周一 01:00 启动，北京时间 09:00。GitHub 调度可能延迟。在 Actions 中选择 `Sync pstack` → `Run workflow`，使用 `main` 可手动检查。没有相关变化时不推送、不建 PR。已有 `sync/pstack-` 更新 PR 时保留人工修改，在运行摘要列出差异，关闭或合并后下一次检查会重新比较。

| 监控来源 | 处理方式 |
| --- | --- |
| `cursor/plugins` 的 `pstack/skills`、`agents`、`assets` | 按 Git 对象和文件模式比较。转换技能头部、插入 OpenCode 执行规则，再用旧版、当前移植版和新版做三方合并。保留本地插件依赖管理，不恢复 `bootstrap.ts`。 |
| `pstack/docs/guide` | 保存英文原文和图片。英文内容变化时检查 [OpenCode 中文版](docs/guide/zh/README.md) 和帮助入口。 |
| `pstack/automations/benny` | 合并候选修改，复查安装、触发、默认试跑和外部权限。保持可选，不在同步时运行。 |
| `pstack` 其余文件 | 从 `plugin.json` 读取版本。平台清单和忽略规则只记录变化。许可、README、新目录等交由维护者检查。 |
| `scripts/check-pstack-docs.mjs`、`scripts/generate-pstack-harness-trees.mjs` | 对比官方维护脚本，人工决定如何调整本地校验与转换逻辑。 |
| `wangzhankun/pstack4codex` 的 `plugins/pstack` 和 `tests` | 只列出参考差异，不覆盖 OpenCode 文件。 |

同步使用浅层、按需读取文件内容的 Git 仓库。比较范围不含官方其他插件或 Claude Code 生成目录。`upstream.json` 仅在对应范围变化时更新，因此记录的提交可能早于上游 `main`。

## 审核更新

1. 对照 PR 中的来源比较链接和文件清单。检查新增运行代码和脚本的安全性，确认本地执行规则、代理名、模型选择、技能调用和权限仍然有效。自动识别平台术语只能覆盖已知写法。
2. 遇到同一段内容冲突、局部删除、未知扩展或需要重新适配的文件，查看 PR 的 `upstream-review.json`。冲突文件保留本地内容，其他条目可能已有候选修改。按路径比较 `main` 与 PR 两份 `upstream.json` 所指向的上游内容，手动完成合并、翻译或说明保留本地实现的理由。逐项解决后删除清单。清单存在时 `npm run validate` 会失败。
3. 检查数量变化时同步更新 README、校验器、测试和指南。运行 `npm ci` 和 `npm run check`。周更任务在独立只读作业中对候选提交调用完整 CI，结果链接在 PR 正文。检查结果和后续提交的 PR CI，人工决定是否合并。**禁止直接合并仍有未处理清单或测试失败的更新。**
4. 拒绝某次更新时关闭 PR，主分支基线保持不变。需要长期保留某个本地实现时，将判断及回归测试写进同步器，避免下次重复冲突。

## 本地复现

在装有 Git、Node.js 22.18+ 的开发仓库执行。预览没有差异时脚本不输出内容。`--apply` 只接受干净的工作区，写入候选文件、基线和必要的审核清单，不提交、不推送。

```sh
npm run sync:upstream
git switch -c review/pstack-update
npm run sync:upstream -- --apply
git status --short
git diff
```

仓库的 Actions 默认令牌保持只读。GitHub 的“允许 Actions 创建和批准 PR”开关需要开启，周更任务只使用建分支和创建 PR 的权限，不批准、不合并。写权限作业只执行受信任的 `main` 同步器，不运行上游脚本。验证作业无写权限，不保存 checkout 凭据。
