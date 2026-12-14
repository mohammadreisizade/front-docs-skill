import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { validateFrontDoc } from "../doc-for-front-team/scripts/validate_front_doc.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, "..");

test("sample-orders-front-doc.md passes strict validation", () => {
  const samplePath = path.join(
    repoRoot,
    "doc-for-front-team/examples/sample-orders-front-doc.md"
  );
  const content = fs.readFileSync(samplePath, "utf8");
  const result = validateFrontDoc(content, "sample-orders-front-doc.md");
  assert.equal(result.ok, true);
  assert.equal(result.errors.length, 0);
  assert.equal(result.warnings.length, 0);
  assert.equal(result.stats.endpoints, 3);
  assert.ok(result.stats.jsonBlocks >= 10);
});

test("catches invalid JSON inside code blocks", () => {
  const doc = "# Doc\n| متد | مسیر |\n| `GET` | `/x` |\n### `GET /api/v1/x`\n200 OK 400 Bad\n```json\n{ bad: 1 }\n```";
  const result = validateFrontDoc(doc);
  assert.equal(result.ok, false);
  assert.ok(result.errors.some((e) => e.code === "INVALID_JSON"));
});

test("catches unresolved placeholders", () => {
  const doc = "# Doc\n### `GET /api/v1/x`\n200 OK 400 {{MISSING}}\n```json\n{}\n```";
  const result = validateFrontDoc(doc);
  assert.equal(result.ok, false);
  assert.ok(result.errors.some((e) => e.code === "UNRESOLVED_PLACEHOLDER"));
});

test("catches endpoint missing error documentation", () => {
  const doc = "# Doc\n### `GET /api/v1/x`\n200 OK\n```json\n{}\n```";
  const result = validateFrontDoc(doc);
  assert.equal(result.ok, false);
  assert.ok(result.errors.some((e) => e.code === "ENDPOINT_MISSING_ERROR"));
});

test("skill frontmatter, links, and .agents/skills.json are valid", () => {
  const skillsJsonPath = path.join(repoRoot, ".agents/skills.json");
  const skillsJson = JSON.parse(fs.readFileSync(skillsJsonPath, "utf8"));
  assert.ok(Array.isArray(skillsJson.entries));
  assert.ok(skillsJson.entries.length > 0);

  const skillDir = path.join(repoRoot, "doc-for-front-team");
  const skillMd = fs.readFileSync(path.join(skillDir, "SKILL.md"), "utf8");
  assert.match(skillMd, /^---\r?\nname: doc-for-front-team\r?\n/);
  assert.match(skillMd, /"dfft"/);

  const links = [...skillMd.matchAll(/\]\((\.\/[^)]+)\)/g)].map((m) => m[1]);
  assert.ok(links.length >= 3);
  for (const rel of links) {
    const target = path.resolve(skillDir, rel);
    assert.ok(fs.existsSync(target), `Missing linked file: ${target}`);
  }
});
