import { afterAll, describe, expect, test } from "bun:test"
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "fs"
import os from "os"
import path from "path"

// Seam: stamp_methodsmith_version.py CLI writes stack_profile.methodsmith_version
// into .methodsmith/config.local.yaml without wiping unrelated keys.

const script = path.join(
  process.cwd(),
  "plugins",
  "methodsmith",
  "skills",
  "method-update",
  "scripts",
  "stamp_methodsmith_version.py",
)
const roots: string[] = []

afterAll(() => {
  for (const root of roots) rmSync(root, { recursive: true, force: true })
})

function workspace(files: Record<string, string> = {}): string {
  const root = mkdtempSync(path.join(os.tmpdir(), "stamp-ver-"))
  roots.push(root)
  for (const [name, content] of Object.entries(files)) {
    const target = path.join(root, name)
    mkdirSync(path.dirname(target), { recursive: true })
    writeFileSync(target, content)
  }
  return root
}

function run(cwd: string, args: string[]) {
  const proc = Bun.spawnSync(["python3", script, ...args], {
    cwd,
    env: { ...process.env, PYTHONPATH: path.join(cwd, "stub") },
  })
  return { code: proc.exitCode, out: proc.stdout.toString(), err: proc.stderr.toString() }
}

const YAML_STUB = `
import json

def safe_load(text):
    if not text or not text.strip():
        return None
    try:
        return json.loads(text)
    except json.JSONDecodeError:
        root = {"stack_profile": {}}
        for line in text.splitlines():
            line = line.strip()
            if not line or line.startswith("#") or line == "stack_profile:":
                continue
            if ":" in line:
                key, value = line.split(":", 1)
                root["stack_profile"][key.strip()] = value.strip()
        return root

def safe_dump(obj, **kw):
    return json.dumps(obj, indent=2, default=str)
`

describe("stamp_methodsmith_version.py", () => {
  test("creates stack_profile.methodsmith_version in an empty config", () => {
    const root = workspace()
    mkdirSync(path.join(root, "stub"))
    writeFileSync(path.join(root, "stub", "yaml.py"), YAML_STUB)
    mkdirSync(path.join(root, ".methodsmith"), { recursive: true })
    const result = run(root, ["--project-root", root, "--version", "9.9.9-test"])
    expect(result.code).toBe(0)
    expect(result.out).toContain("methodsmith_version=9.9.9-test")
    const cfg = JSON.parse(readFileSync(path.join(root, ".methodsmith", "config.local.yaml"), "utf8"))
    expect(cfg.stack_profile.methodsmith_version).toBe("9.9.9-test")
  })

  test("preserves unrelated stack_profile keys when updating version", () => {
    const root = workspace({
      ".methodsmith/config.local.yaml": JSON.stringify({
        stack_profile: { language: "r", methodsmith_version: "1.0.0" },
        phi_environment: { mode: "schema-only" },
      }),
    })
    mkdirSync(path.join(root, "stub"))
    writeFileSync(path.join(root, "stub", "yaml.py"), YAML_STUB)
    const result = run(root, ["--project-root", root, "--version", "2.0.0"])
    expect(result.code).toBe(0)
    const cfg = JSON.parse(readFileSync(path.join(root, ".methodsmith", "config.local.yaml"), "utf8"))
    expect(cfg.stack_profile.language).toBe("r")
    expect(cfg.stack_profile.methodsmith_version).toBe("2.0.0")
    expect(cfg.phi_environment.mode).toBe("schema-only")
  })

  test("reads version from plugin.json when --from-plugin-json is set", () => {
    const root = workspace({
      "plugin.json": JSON.stringify({ name: "methodsmith", version: "3.1.4" }),
    })
    mkdirSync(path.join(root, "stub"))
    writeFileSync(path.join(root, "stub", "yaml.py"), YAML_STUB)
    mkdirSync(path.join(root, ".methodsmith"), { recursive: true })
    const result = run(root, [
      "--project-root",
      root,
      "--from-plugin-json",
      path.join(root, "plugin.json"),
    ])
    expect(result.code).toBe(0)
    const cfg = JSON.parse(readFileSync(path.join(root, ".methodsmith", "config.local.yaml"), "utf8"))
    expect(cfg.stack_profile.methodsmith_version).toBe("3.1.4")
  })

  test("exits 1 when neither --version nor --from-plugin-json is given", () => {
    const root = workspace()
    mkdirSync(path.join(root, "stub"))
    writeFileSync(path.join(root, "stub", "yaml.py"), YAML_STUB)
    const result = run(root, ["--project-root", root])
    expect(result.code).toBe(1)
  })
})
