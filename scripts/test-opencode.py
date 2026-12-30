import json
import os
from pathlib import Path
import socket
import subprocess
from tempfile import TemporaryDirectory
from time import monotonic, sleep
from urllib.parse import urlencode


def install(destination):
    destination.mkdir()
    packed = subprocess.check_output(
        ["npm", "pack", "--json", "--pack-destination", destination], text=True
    )
    archive = destination / json.loads(packed)[0]["filename"]
    subprocess.run([
        "npm", "install", "--prefix", destination, "--ignore-scripts", "--prefer-offline",
        "--no-audit", "--no-fund", archive,
    ], check=True)
    return destination / "node_modules/pstack4opencode"


def exercise(home, plugin):
    project = home / "project"
    project.mkdir(parents=True)
    (project / "opencode.json").write_text(json.dumps({"plugins": [str(plugin)]}))
    env = {"HOME": str(home), "PATH": os.environ["PATH"]}

    def cli(*args):
        return subprocess.check_output(
            ["opencode", *args], cwd=project, env=env, text=True, timeout=45
        ).strip()

    def api(path, body=None):
        if body is None:
            return json.loads(cli("api", "get", "/api/" + path))
        result = cli("api", "post", "/api/" + path, "--data", json.dumps(body))
        return json.loads(result or "null")

    def registry(kind, key="id"):
        query = urlencode({"location[directory]": str(project)})
        items = api(kind + "?" + query)["data"]
        return {item[key]: item for item in items if item[key].startswith("pstack")}

    def ready():
        deadline = monotonic() + 30
        while monotonic() < deadline:
            if registry("command", "name").keys() == {"pstack", "pstack-help", "pstack-setup"}:
                return
            sleep(0.2)
        raise AssertionError("OpenCode did not load all pstack commands")

    def command(name, text, target, **attachments):
        session = api("session", {
            "title": "pstack fixture", "location": {"directory": str(project)},
            "model": {"providerID": "pstack-offline-fixture", "id": "unavailable"},
        })["data"]
        sid = session["id"]
        api(f"session/{sid}/command", {"name": name, "text": text, **attachments})
        messages = json.loads(cli("api", "session.message.list", "--param", f"sessionID={sid}", "--param", "limit=20"))
        message, = (m for m in messages["data"] if m["type"] == "user")
        selected, = (s for s in message["skills"] if s["id"] == target)
        assert "<skill_content" in selected["text"]
        assert message["text"] == (text or "Introduce pstack and recommend a first workflow.")
        return message

    print(cli("--version"))
    if cli("service", "status") != "stopped":
        raise RuntimeError("Expected an isolated service directory")
    with socket.socket() as sock:
        sock.bind(("127.0.0.1", 0))
        cli("service", "set", "port", str(sock.getsockname()[1]))
    try:
        ready()
        skills = registry("skill")
        assert len(skills) == 60
        assert [k for k, v in skills.items() if v["autoinvoke"]] == ["pstack-setup-pstack"]
        for key, value in skills.items():
            path = plugin / "skills" / key.removeprefix("pstack-") / "SKILL.md"
            assert path.samefile(value["path"]) and value["content"] == path.read_text().split("---\n", 2)[2]
        agents = registry("agent")
        assert set(agents) == {"pstack-poteto-agent", "pstack-comment-sicko"}
        assert all(agent["mode"] == "subagent" and agent["system"] for agent in agents.values())
        message = command(
            "pstack", "   @explore 检查", "pstack-poteto-mode",
            agents=[{"name": "explore", "mention": {"start": 3, "end": 11, "text": "@explore"}}],
            skills=[{"id": "pstack-why"}, {"id": "pstack-poteto-mode"}],
        )
        mention = message["agents"][0]["mention"]
        assert message["text"][mention["start"]:mention["end"]] == "@explore"
        assert any(s["id"] == "pstack-why" for s in message["skills"])
        command("pstack-help", "", "pstack-poteto-help")
        command("pstack-setup", "检查配置", "pstack-setup-pstack")
        local = project / ".opencode"
        skill = local / "skills/pstack-why/SKILL.md"
        skill.parent.mkdir(parents=True)
        skill.write_text("---\ndescription: local\n---\nProject skill")
        (local / "agents").mkdir()
        (local / "agents/pstack-poteto-agent.md").write_text("---\nmode: subagent\n---\nProject agent")
        api("location/reload", {})
        ready()
        assert registry("skill")["pstack-why"]["content"].strip() == "Project skill"
        assert registry("agent")["pstack-poteto-agent"]["system"].strip() == "Project agent"
        print("Verified installed skills, subagents, command admission, message recovery and project overrides")
    finally:
        cli("service", "stop")


if __name__ == "__main__":
    if not __debug__:
        raise RuntimeError("The integration test requires Python assertions. Disable optimization.")
    with TemporaryDirectory(prefix="pstack-") as folder:
        root = Path(folder).resolve()
        exercise(root / "home", install(root / "package"))
