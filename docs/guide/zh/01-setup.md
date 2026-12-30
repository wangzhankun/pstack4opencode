# 01 安装和第一次运行

准备支持 V2 插件的 OpenCode、Git 和网络连接。在终端安装插件。

```bash
opencode plugin add github:wangzhankun/pstack4opencode
opencode plugin list
```

在列表中找到安装时用的仓库名。若已安装，直接检查列表即可。需要更新或卸载时，见[安装说明](../../../README.md#更新与卸载)。

## 确认命令能用

在要分析的项目目录运行 `opencode`。下面的请求都在 OpenCode 输入框里发送。

```text
/pstack-help 我第一次使用这个插件。怎样只读地查清一个功能是怎么工作的？给一条能直接发送的请求。
```

你应该得到一条带 `/pstack` 或 `@pstack-how` 的示例和对应说明。若输入框找不到命令，执行 `/reload`，再按[排错步骤](10-recipes-and-pitfalls.md#命令没有出现)核对安装位置。

选一个你能亲自核对的功能，试跑一次。没有订单模块的项目可以改成“打开设置页”或“解析命令行参数”。

```text
/pstack 只读追踪订单列表的导出按钮。找出点击处理函数、发出的请求和生成 CSV 的函数。每一步给出文件路径和符号名。遇到仓库外的服务就在边界停下。
```

打开回复中第一个文件，核对处理函数实际调用了谁。如果服务端在另一个仓库，报告应指出最后能确认的请求。仅凭前端代码还不知道服务器怎样生成文件。

## 何时配置子代理

先用当前会话的模型即可。要指定某类任务的模型或推理档位，再发送下面的请求。

```text
/pstack-setup 检查当前环境能否为子代理指定模型。列出可用于代码评审的模型和档位，先不要写配置。
```

例如，想让评审用特定模型，可以从返回的目录选一个完整 ID，替换下文的 `provider/model`。

```text
/pstack-setup 只把 interrogate reviewers 的第一席设为 provider/model，保留其余设置。校验后再保存，告诉我哪些角色继承当前会话。
```

偏好保存在 `~/.config/opencode/pstack-models.json`。设置了 `XDG_CONFIG_HOME` 时，路径为 `$XDG_CONFIG_HOME/opencode/pstack-models.json`。这份文件会影响其他项目中的 pstack 委派。只想试一次时，在当次请求中指定模型即可。工具必须支持模型选择，目标模型也必须可用。详见[角色表](../../../OPENCODE.md#delegation)和[设置技能](../../../skills/setup-pstack/SKILL.md)。

多个候选方案会分别消耗模型用量。第一次调查可以指定只读范围、一个入口和一个停止点。需要反复验证应用时，另行[创建项目验证技能](06-verify-and-ship.md#让下一次验证可以重跑)。

[目录](README.md) · [下一章　用主命令选择流程](02-poteto-mode.md)
