import { shrink } from "./shrink.js";
const pool = [],
  queue = [];
export function boot(update) {
  for (let i = 0; i < 2; i++) {
    const slot = {};
    pool.push(slot);
    function start() {
      const w = (slot.worker = new Worker("/worker.js", { type: "module" }));
      slot.ready = false;
      w.onmessage = ({ data }) => {
        if (w !== slot.worker) return;
        if (data !== "ready") {
          clearTimeout(slot.timer);
          slot.resolve(data);
          slot.resolve = null;
        }
        slot.ready = true;
        update(pool.filter((x) => x.ready || x.resolve).length);
        pump();
      };
      w.onerror = () => {
        if (w !== slot.worker) return;
        clearTimeout(slot.timer);
        slot.ready = false;
        slot.reject?.(Error("Python worker failed"));
        slot.resolve = null;
        for (const job of queue.splice(0))
          job[4](Error("Python worker unavailable"));
        update(-1);
      };
    }
    slot.start = start;
    start();
  }
  return () => {
    pool.splice(0).forEach((s) => {
      clearTimeout(s.timer);
      s.worker.terminate();
    });
  };
}
function pump() {
  for (const s of pool)
    if (s.ready && queue.length) {
      const [code, input, ms, done, reject] = queue.shift();
      s.ready = false;
      const started = performance.now();
      s.reject = reject;
      s.resolve = (data) =>
        done({
          ...data,
          ms: Math.round((performance.now() - started) * 10) / 10,
        });
      s.worker.postMessage([code, input]);
      s.timer = setTimeout(() => {
        s.worker.terminate();
        s.resolve({ v: "TLE", out: "Time limit exceeded" });
        s.resolve = null;
        s.reject = null;
        s.start();
      }, ms);
    }
}
const run = (code, input, ms) =>
  new Promise((resolve, reject) => {
    queue.push([code, input, ms, resolve, reject]);
    pump();
  });
export function cancel() {
  const err = Error("Audit canceled. No report was published.");
  for (const job of queue.splice(0)) job[4](err);
  for (const slot of pool)
    if (slot.resolve) {
      clearTimeout(slot.timer);
      slot.reject(err);
      slot.resolve = null;
      slot.worker.onmessage = null;
      slot.worker.terminate();
      slot.start();
    }
}
export const parts = (x) =>
  x.trim()
    ? x.split(/^---[ \t]*\r?$/m).map((t) => t.replace(/^\r?\n|\r?\n$/g, ""))
    : [];
export const countTests = (p) =>
  parts(p.sample).length + parts(p.existing).length + p.gens.length;
const norm = (x) => x.trim().replace(/\s+/g, " ");
export async function audit(p, emit, samplesOnly = false) {
  if (!Number.isInteger(p.ms) || p.ms < 1 || p.ms > 2147483647)
    throw Error("Invalid time limit");
  const samples = parts(p.sample),
    answers = parts(p.answer);
  if (!samples.length || samples.some((x) => !x.trim()) || !p.code.trim())
    throw Error("Provide a solution and nonempty sample inputs in Studio.");
  if (answers.length && answers.length !== samples.length)
    throw Error(
      "Provide one answer per sample, separated by --- on its own line.",
    );
  const rows = [],
    trivial = new Set(),
    found = new Set();
  const send = () => emit(structuredClone(rows), [...trivial]);
  const exec = (code, input) => run(code, input, p.ms);
  async function oracle(raw) {
    const val = await run(
      p.validator +
        '\nimport sys\nassert not sys.stdin.read().strip(), "Extra input"',
      raw,
      5000,
    );
    if (val.v !== "AC") return { error: val.out };
    const ref = await exec(p.code, raw);
    return ref.v === "AC"
      ? { expected: ref.out, refMs: ref.ms }
      : { error: "Reference · " + ref.out };
  }
  async function compare(raw, expected, out) {
    if (!p.custom) return norm(expected) === norm(out);
    const check = await run(
      p.checker +
        "\n__fcp_result=check(" +
        JSON.stringify(raw) +
        "," +
        JSON.stringify(expected) +
        "," +
        JSON.stringify(out) +
        ")\nassert isinstance(__fcp_result,bool), 'Expected a boolean'\nprint(__fcp_result)",
      "",
      5000,
    );
    if (check.v !== "AC") throw Error("Checker · " + check.out);
    if (!["True", "False"].includes(check.out.trim()))
      throw Error(
        "Checker must return a boolean without printing other output.",
      );
    return check.out.trim() === "True";
  }
  async function judge(i, raw, expected) {
    const r = await exec(p.mutants[i][1], raw);
    if (r.v === "AC" && !(await compare(raw, expected, r.out))) r.v = "WA";
    return r;
  }
  const tests = [
    ...samples.map((x, i) => [
      samples.length === 1 ? "Sample" : "Sample " + (i + 1),
      x,
      "sample",
      null,
      null,
      answers[i],
    ]),
    ...parts(p.existing).map((x, i) => ["Existing " + (i + 1), x, "existing"]),
      ...p.gens.map(([name, code, n, , note]) => [
        name,
        "",
        n ? "stress" : "targeted",
        (n) => run("N=" + n + "\n" + code, "", 5000),
        n || 1,
        undefined,
        note || "",
      ]),
  ];
  for (const [name, input, type, gen, n, answer, note] of tests) {
    if (samplesOnly && type !== "sample") return;
    const row = { name, type, raw: input, note: note || "", cells: [] };
    rows.push(row);
    send();
    if (gen) {
      const g = await gen(n);
      if (g.v !== "AC") {
        row.error = g.out;
        send();
        continue;
      }
      row.raw = g.out;
    }
    Object.assign(row, await oracle(row.raw));
    send();
    if (row.error) {
      if (type === "sample") throw Error(row.error);
      continue;
    }
    if (
      type === "sample" &&
      answer !== undefined &&
      !(await compare(row.raw, answer, row.expected))
    )
      throw Error(
        name + " · Reference output disagrees with the supplied answer",
      );
    if (samplesOnly) continue;
    await Promise.all(
      p.mutants.map(async (_, i) => {
        const result = (row.cells[i] = await judge(i, row.raw, row.expected));
        if (type === "sample" && result.v !== "AC") trivial.add(i);
        send();
      }),
    );
  }
  for (const row of rows)
    for (const [i, c] of row.cells.entries()) {
      if (trivial.has(i) || found.has(i) || c.v === "AC") continue;
      found.add(i);
      c.steps = [];
      c.probes = 0;
      c.active = true;
      send();
      async function probe(raw) {
        c.probes++;
        const { expected, error } = await oracle(raw);
        if (error) return false;
        const r = await judge(i, raw, expected);
        if (r.v !== c.v) return false;
        c.min = { raw, expected, ...r };
        c.steps.push(raw.length);
        send();
        return true;
      }
      if (c.v !== "TLE") await shrink(row.raw, probe);
      else {
        const [, , , gen, n] = tests[rows.indexOf(row)];
        if (gen && n > 1) {
          let lo = 1,
            hi = n;
          while (lo < hi) {
            let mid = Math.floor((lo + hi) / 2),
              g = await gen(mid);
            if (g.v === "AC" && (await probe(g.out))) hi = mid;
            else lo = mid + 1;
          }
          c.scale = hi;
        }
      }
      c.active = false;
      send();
    }
}
export async function sha256Hex(text) {
  if (!globalThis.crypto?.subtle) return "";
  const buf = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(text),
  );
  return Array.from(new Uint8Array(buf), (b) =>
    b.toString(16).padStart(2, "0"),
  ).join("");
}
export function buildAuditSummary(p, rows, trivial) {
  const valid = p.mutants.map((_, i) => i).filter((i) => !trivial.includes(i));
  const kills = (i, existingOnly = false) =>
    rows.filter(
      (r) =>
        r.type !== "sample" &&
        (!existingOnly || r.type === "existing") &&
        r.cells[i] &&
        r.cells[i].v !== "AC",
    );
  const annotations = [];
  for (const i of valid) {
    const first = kills(i)[0];
    if (!first) continue;
    const j = rows.indexOf(first);
    const cell = first.cells[i];
    const origLen = first.raw.length;
    const minLen = cell.min?.raw.length ?? origLen;
    const reductionPct =
      origLen > 0 && cell.min
        ? Math.round(((origLen - minLen) / origLen) * 100)
        : 0;
    annotations.push({
      rowIdx: j,
      colIdx: i,
      testName: first.name,
      testType: first.type,
      candidateName: p.mutants[i][0],
      verdict: cell.v,
      origLen,
      minLen,
      reductionPct,
      scale: cell.scale || null,
      note:
        first.note ||
        p.mutants[i][4] ||
        "Exposes divergence between intended solution and candidate approach.",
    });
  }
  const recommendations = [];
  const survivors = valid.filter((i) => !kills(i).length);
  if (survivors.length) {
    recommendations.push(
      `Add targeted tests for surviving candidate(s): ${survivors
        .map((i) => p.mutants[i][0])
        .join(", ")}.`,
    );
  }
  if (!rows.some((r) => !r.error && r.type === "stress")) {
    recommendations.push(
      "Add an N-parameterized stress test near maximum constraints to detect asymptotic TLE/MLE regressions.",
    );
  }
  if (!p.existing?.trim()) {
    recommendations.push(
      "Paste existing pretest cases in Studio to quantify the Existing vs. Adversarial kill-rate delta.",
    );
  }
  return { valid, kills, annotations, recommendations, survivors };
}
