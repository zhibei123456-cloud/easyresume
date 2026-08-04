import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

test("ships the production landing page", async () => {
  const [page, landing] = await Promise.all([
    readFile(new URL("../app/page.tsx", import.meta.url), "utf8"),
    readFile(
      new URL("../app/components/workspace/LandingPage.tsx", import.meta.url),
      "utf8",
    ),
  ]);
  const source = `${page}\n${landing}`;
  assert.match(source, /简页/);
  assert.match(source, /本地模式/);
  assert.match(source, /\/local/);
  assert.doesNotMatch(source, /SkeletonPreview|codex-preview/);
});

test("ships the complete workspace and editor route surface", async () => {
  const files = await Promise.all(
    [
      "../app/local/page.tsx",
      "../app/console/page.tsx",
      "../app/local/resumes/[resumeId]/edit/page.tsx",
      "../app/local/resumes/[resumeId]/edit/editor-client.tsx",
      "../app/resumes/[resumeId]/edit/page.tsx",
      "../app/resumes/[resumeId]/edit/editor-client.tsx",
      "../app/local/workspace-client.tsx",
      "../app/privacy/page.tsx",
      "../app/terms/page.tsx",
      "../app/api/resumes/route.ts",
      "../app/api/resumes/[resumeId]/avatar/route.ts",
    ].map((path) => readFile(new URL(path, import.meta.url), "utf8")),
  );
  assert.equal(files.length, 11);
  assert.match(files.join("\n"), /ResumeEditorClient/);
  assert.match(files.join("\n"), /ResumeWorkspaceClient/);
});

test("keeps local data device-bound and capped", async () => {
  const source = await readFile(
    new URL("../app/lib/local-resume-store.ts", import.meta.url),
    "utf8",
  );
  assert.match(source, /LOCAL_RESUME_LIMIT = 20/);
  assert.match(source, /indexedDB/);
  assert.match(source, /BroadcastChannel/);
});
