import { test } from "node:test";
import assert from "node:assert/strict";
import { shrink } from "./src/shrink.js";
for (const sep of [" ", "\n"])
  test("preserve valid count and mismatch " + JSON.stringify(sep), async () => {
    let probes = 0;
    const result = await shrink("4\n" + [3, 8, 1, 5].join(sep), async (raw) => {
      probes++;
      const [n, ...xs] = raw.split(/\s+/).map(Number);
      return n === xs.length && xs.includes(8);
    });
    assert.equal(result, "1\n8");
    assert.ok(probes <= 40);
  });
import {
  parts,
  countTests,
  audit,
  sha256Hex,
  buildAuditSummary,
} from "./src/engine.js";
test("multiple samples use line delimiters, including CRLF", () => {
  assert.deepEqual(parts("2\r\n1 2\r\n---\r\n1\r\n9"), ["2\r\n1 2", "1\r\n9"]);
  assert.equal(countTests({ sample: "a\n---\nb", existing: "", gens: [1] }), 3);
});
test("sample pairing fails before any worker receives a job", async () => {
  await assert.rejects(
    audit({ code: "pass", ms: 50, sample: "a\n---\nb", answer: "1" }),
    /one answer per sample/,
  );
});
test("discard complete variable length cases while preserving T", async () => {
  const reduced = await shrink("3\n2\n3 4\n1\n9\n3\n1 2 3", async (s) => {
    const [t, ...lines] = s.split("\n");
    return (
      2 * Number(t) === lines.length &&
      lines.every(
        (x, i) => i % 2 || Number(x) === lines[i + 1].split(" ").length,
      ) &&
      lines.includes("9")
    );
  });
  assert.equal(reduced, "1\n1\n9");
});
test("no successful probe means unchanged input within budget", async () => {
  const raw = Array(80).fill("57").join("\n");
  let n = 0;
  assert.equal(
    await shrink(raw, async () => {
      n++;
      return false;
    }),
    raw,
  );
  assert.equal(n, 40);
});
test("CRLF inputs shrink cleanly without stray carriage returns", async () => {
  const reduced = await shrink("3\r\n5\r\n9\r\n2", async (s) => {
    assert.ok(!s.includes("\r"));
    const [n, ...xs] = s.split("\n").map(Number);
    return n === xs.length && xs.includes(9);
  });
  assert.equal(reduced, "1\n9");
});
test("buildAuditSummary computes annotations, survivors, and recommendations", () => {
  const p = {
    existing: "",
    mutants: [
      ["Greedy", "pass", null, false, "Greedy choice fails on overlap"],
      ["Slow", "pass", null, false, "Quadratic loop"],
    ],
  };
  const rows = [
    {
      name: "Trap",
      type: "targeted",
      raw: "1234567890",
      note: "Exposes greedy swap",
      cells: [
        { v: "WA", min: { raw: "12" } },
        { v: "AC" },
      ],
    },
  ];
  const summary = buildAuditSummary(p, rows, []);
  assert.deepEqual(summary.valid, [0, 1]);
  assert.deepEqual(summary.survivors, [1]);
  assert.equal(summary.annotations.length, 1);
  assert.equal(summary.annotations[0].reductionPct, 80);
  assert.equal(summary.annotations[0].note, "Exposes greedy swap");
  assert.equal(summary.recommendations.length, 3);
});
test("sha256Hex returns deterministic 64-char hex digest", async () => {
  const hash = await sha256Hex("3\n1 2 3");
  assert.equal(hash.length, 64);
  assert.equal(hash, await sha256Hex("3\n1 2 3"));
});
