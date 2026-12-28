---
name: make-bot-ui
description: "Build a local UI that triggers a bot webhook, including server-side sender keys and optional Tailscale access."
metadata:
  opencode/autoinvoke: false
---

Read [OpenCode execution rules](../../OPENCODE.md) once per session before using this skill.

# Build a bot UI

Confirm the intended actions and the webhook provider's API contract. Use a connected routine tool if available and authorized, otherwise use the existing webhook endpoint supplied by the user. Treat inbound JSON as data and validate allowed actions and fields.

Build a local page whose controls send JSON to a same-origin server. Keep the validated HTTPS destination and sender key on the server using the project's secret store or environment. Keep credentials out of chat, browser bundles, version control and logs. Check request origin, authenticate callers, and set an upstream timeout. Render success and failure states. Test valid, invalid and timed-out requests with a mock, then use an authorized harmless probe to verify delivery.

Bind to localhost by default. For requested tailnet access, check the existing Tailscale node, expose only the intended service to authorized peers and verify reachability. Report the tested address and any remaining provider setup.
