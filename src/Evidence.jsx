import React, { useState, useEffect } from "react";
import { diffLines } from "diff";
import {
  Search,
  History,
  ChevronRight,
  Copy,
  Check,
  GitCompare,
  Sparkles,
  AlertTriangle,
  Activity,
  X,
} from "lucide-react";
import { countTests, buildAuditSummary } from "./engine";
import { listRuns } from "./history";
export function Changes({ before, after }) {
  const [only, toggle] = useState(false);
  const chunks = diffLines(before, after, { timeout: 250 });
  if (!chunks) return <p>Diff too large. Review the source directly.</p>;
  let a = 0,
    b = 0;
  const count = (k) =>
    chunks.filter((x) => x[k]).reduce((sum, c) => sum + c.count, 0);
  return (
    <>
      <div className="bar">
        <GitCompare />
        Changes <span>+{count("added")}</span>
        <strong className="red">−{count("removed")}</strong>
        <button className="push" onClick={() => toggle(!only)}>
          {only ? "Show all" : "Changes only"}
        </button>
      </div>
      <div className="diff">
        {chunks.map((c, i) =>
          c.value
            .replace(/\n$/, "")
            .split("\n")
            .map((line, j) => {
              const l = c.added ? "" : ++a,
                r = c.removed ? "" : ++b;
              return only && !c.added && !c.removed ? null : (
                <div
                  key={i + "-" + j}
                  className={c.added ? "AC" : c.removed ? "WA" : ""}
                >
                  <i>{l}</i>
                  <i>{r}</i>
                  {c.added ? "+" : c.removed ? "−" : " "} {line}
                </div>
              );
            }),
        )}
      </div>
    </>
  );
}
export function RunHistory({ idx, reopen, close }) {
  const [runs, set] = useState(null),
    [error, E] = useState(false);
  useEffect(() => {
    listRuns(idx)
      .then((x) => set(x.reverse()))
      .catch(() => E(true));
  }, [idx]);
  return (
    <dialog
      className="history"
      ref={(el) => {
        if (el && !el.open) el.showModal();
      }}
      onCancel={close}
    >
      <div className="bar">
        <History />
        <strong>Run history</strong>
        <button className="push" onClick={close} aria-label="Close history">
          <X />
        </button>
      </div>
      <p>
        The last 8 completed audits for this problem are stored in this browser.
        Opening a snapshot keeps your draft intact.
      </p>
      {error
        ? "Browser storage unavailable."
        : !runs
          ? "Loading…"
          : !runs.length
            ? "No completed audits yet."
            : runs.map((x) => (
                <button key={x.id} onClick={() => reopen(x)}>
                  <span>#{x.id}</span>
                  <div>
                    {x.p.title}
                    <sub>
                      {new Date(x.at).toLocaleString()} · {x.duration} s ·{" "}
                      {x.rows.length} tests
                    </sub>
                  </div>
                  <em>{x.rate}</em>
                  <ChevronRight />
                </button>
              ))}
    </dialog>
  );
}
function Input({ raw }) {
  const [copied, C] = useState(false);
  return (
    <>
      <div className="bar">
        <strong>Input</strong>
        <code>{raw.length.toLocaleString()} chars</code>
        <button
          className="push"
          onClick={async () => {
            await navigator.clipboard.writeText(raw);
            C(true);
            setTimeout(() => C(false), 1200);
          }}
        >
          {copied ? <Check /> : <Copy />}
          {copied ? "Copied" : "Copy"}
        </button>
      </div>
      <pre>
        {raw.slice(0, 5000)}
        {raw.length > 5000 ? "… (preview)" : ""}
      </pre>
    </>
  );
}
function Comparison({ test, result, custom }) {
  const tokens = (x) => x.match(/\S+/g) || [],
    a = tokens(test.expected),
    b = tokens(result.out);
  let i = 0;
  while (i < a.length && a[i] === b[i]) i++;
  return (
    <>
      <Input raw={test.raw} />
      {result.v === "WA" && (
        <p className="red">
          {custom
            ? "Rejected by checker.py"
            : "Token " +
              (i + 1) +
              " · expected " +
              (a[i] ?? "end of output") +
              " · received " +
              (b[i] ?? "end of output")}
        </p>
      )}
      Expected<pre className="AC">{test.expected.slice(0, 5000)}</pre>Actual
      <pre className={result.v}>{result.out.slice(0, 5000) || "(empty)"}</pre>
    </>
  );
}
function ReviewSource({ before, after }) {
  const [show, set] = useState(false);
  return (
    <>
      {show ? (
        <Changes before={before} after={after} />
      ) : (
        <button onClick={() => set(true)}>Show diff</button>
      )}
      <pre>{after}</pre>
    </>
  );
}
export function Lab({ p, rows, trivial, focus, P, busy, done, run }) {
  const [search, S] = useState(""),
    [filter, F] = useState("All"),
    [typeFilter, TF] = useState("all");
  const [j, i] = focus,
    row = rows[j],
    c = row?.cells[i],
    cells = rows.flatMap((r) => r.cells).filter(Boolean);
  const total = countTests(p),
    completed = rows.filter(
      (r) => r.error || r.cells.filter(Boolean).length === p.mutants.length,
    ).length;
  const active = busy && cells.find((c) => c.active);
  const { annotations } = buildAuditSummary(p, rows, trivial);
  const reductionPct =
    row && c?.min && row.raw.length > 0
      ? Math.round(((row.raw.length - c.min.raw.length) / row.raw.length) * 100)
      : 0;
  const misconceptionText =
    row && p.mutants[i] ? row.note || p.mutants[i][4] || "" : "";
  const shown = rows
    .map((r, id) => [r, id])
    .filter(
      ([r]) =>
        (typeFilter === "all" || r.type === typeFilter) &&
        (r.name + " " + r.type).toLowerCase().includes(search.toLowerCase()) &&
        (filter === "All" ||
          (filter === "Rejected"
            ? r.error
            : r.cells.some((c) => c?.v === filter))),
    );
  return (
    <>
      <div className="panel">
        <div className="bar top">
          <Activity />
          <strong role="status">
            {active
              ? "Minimizing failure" +
                (active.probes ? ` · ${active.probes}/40 probes` : "")
              : done
                ? "Completed"
                : busy
                  ? "Executing"
                  : "Stopped"}
          </strong>
          {run?.id && <code>#{run.id}</code>}
          <em>
            {completed} / {total} tests　{run?.duration && run.duration + " s"}
          </em>
        </div>
        <progress max={total || 1} value={completed} />
        <div className="bar filters">
          <div className="search">
            <Search />
            <input
              aria-label="Filter tests"
              placeholder="Filter tests…"
              value={search}
              onChange={(e) => S(e.target.value)}
            />
          </div>
          {["All", "AC", "WA", "RE", "TLE", "Rejected"].map((x) => (
            <button
              key={x}
              aria-pressed={filter === x}
              className={filter === x ? "on" : ""}
              onClick={() => F(x)}
            >
              {x}{" "}
              <code>
                {x === "All"
                  ? rows.length
                  : x === "Rejected"
                    ? rows.filter((r) => r.error).length
                    : rows.filter((r) => r.cells.some((c) => c?.v === x))
                        .length}
              </code>
            </button>
          ))}
        </div>
        {rows.length > 0 && (
          <div className="bar type-filters">
            <small>SOURCE</small>
            {[
              ["all", "All sources"],
              ["sample", "Sample"],
              ["existing", "Existing"],
              ["targeted", "Targeted"],
              ["stress", "Stress"],
            ].map(([val, label]) => (
              <button
                key={val}
                aria-pressed={typeFilter === val}
                className={typeFilter === val ? "on" : ""}
                onClick={() => TF(val)}
              >
                {label}
              </button>
            ))}
          </div>
        )}
        <div className="matrix">
          <table>
            <thead>
              <tr>
                <th>Test case</th>
                {p.mutants.map(([name], i) => (
                  <th key={i}>
                    {name}
                    {trivial.includes(i) && <sub>Trivial</sub>}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {shown.map(([r, j]) => (
                <tr key={j}>
                  <td>
                    {r.name}
                    <sub>{r.type}</sub>
                  </td>
                  {r.error ? (
                    <td colSpan={p.mutants.length} className="WA">
                      Rejected · {r.error}
                    </td>
                  ) : (
                    p.mutants.map(([name], i) => {
                      const cell = r.cells[i];
                      return (
                        <td key={i}>
                          <button
                            disabled={!cell}
                            aria-label={
                              r.name +
                              " / " +
                              name +
                              " / " +
                              (cell?.v || "Pending")
                            }
                            className={
                              (cell?.v || "") +
                              (focus[0] === j && focus[1] === i
                                ? " chosen"
                                : "")
                            }
                            onClick={() => P([j, i])}
                          >
                            {cell?.v || "…"}
                            {cell && <code>{cell.ms} ms</code>}
                          </button>
                        </td>
                      );
                    })
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {!shown.length && (
          <button
            onClick={() => {
              S("");
              F("All");
              TF("all");
            }}
          >
            No matching tests · Clear filters
          </button>
        )}
      </div>
      {annotations.length > 0 && (
        <div className="panel pad annotations">
          <div className="bar">
            <AlertTriangle />
            <strong>Exposed flaws</strong>
            <code>{annotations.length}</code>
          </div>
          <div className="annotation-list">
            {annotations.map((a) => (
              <button
                key={a.rowIdx + "-" + a.colIdx}
                className={
                  "annotation-item" +
                  (focus[0] === a.rowIdx && focus[1] === a.colIdx
                    ? " chosen"
                    : "")
                }
                onClick={() => P([a.rowIdx, a.colIdx])}
              >
                <code className={a.verdict}>{a.verdict}</code>
                <strong>
                  {a.testName} → {a.candidateName}
                </strong>
                {a.reductionPct > 0 && (
                  <code className="badge-min">−{a.reductionPct}%</code>
                )}
                {a.scale && (
                  <code className="badge-min">N ≈ {a.scale.toLocaleString()}</code>
                )}
                <sub>{a.note}</sub>
              </button>
            ))}
          </div>
        </div>
      )}
      {c && shown.some(([, id]) => id === j) && (
        <div className="panel pad" key={focus.join("-")}>
          <div className="bar">
            <GitCompare />
            <strong>
              {row.name} / {p.mutants[i][0]}
            </strong>
            <code className={c.v}>{c.v}</code>
            {reductionPct > 0 && (
              <code className="badge-min">
                {row.raw.length} → {c.min.raw.length} chars (−{reductionPct}%)
              </code>
            )}
            <em>
              {c.ms} ms / {p.ms} ms limit
              {row.refMs !== undefined ? ` · ref ${row.refMs} ms` : ""}
            </em>
          </div>
          {misconceptionText && (
            <div className="misconception">
              <Sparkles />
              <div>
                <small>MISCONCEPTION TARGETED</small>
                <p>{misconceptionText}</p>
              </div>
            </div>
          )}
          {c.steps && (
            <p key={c.steps.length} className="steps">
              {busy && c.active ? "Minimizing… " : ""}
              {c.probes} probes · {[row.raw.length, ...c.steps].join(" → ")}{" "}
              chars {c.scale && " · Estimated timeout N = " + c.scale}
            </p>
          )}
          <div className={c.min ? "split" : ""}>
            <div>
              <h4>Original</h4>
              <Comparison test={row} result={c} custom={p.custom} />
            </div>
            {c.min && (
              <div>
                <h4>Minimized</h4>
                <Comparison test={c.min} result={c.min} custom={p.custom} />
              </div>
            )}
          </div>
          <details>
            <summary>Review candidate source</summary>
            <ReviewSource before={p.code} after={p.mutants[i][1]} />
          </details>
        </div>
      )}
    </>
  );
}
export function Report({ rows, p, kills, rate, valid, trivial, inspect, run }) {
  const { recommendations, survivors: missed } = buildAuditSummary(
      p,
      rows,
      trivial,
    ),
    old = valid.filter((i) => kills(i, true).length).length,
    rejected = rows.filter((r) => r.error);
  return (
    <>
      <div className="panel pad">
        <div className="bar">
          <Activity />
          <strong>Kill rate</strong>
          <em>
            {run?.id && "#" + run.id + " · "}
            {run?.duration} s
          </em>
        </div>
        <div className="metrics">
          {[
            ["Existing", old, rate(true)],
            ["Combined", valid.length - missed.length, rate(false)],
          ].map(([title, n, pct]) => (
            <div key={title}>
              {title}
              <h1>{pct}</h1>
              <progress max={valid.length || 1} value={n} />
              {n} of {valid.length} eligible candidates
            </div>
          ))}
        </div>
        {valid.length ? (
          missed.length ? (
            <p className="warn">
              Coverage gaps · {missed.map((i) => p.mutants[i][0]).join(", ")}
            </p>
          ) : (
            <span>All eligible candidates caught.</span>
          )
        ) : (
          <p>No eligible candidates. Add solutions that pass the samples.</p>
        )}
        <p>
          {trivial.length} trivial candidates excluded · {rejected.length}{" "}
          rejected inputs excluded
        </p>
        {rejected.map((r, i) => (
          <div className="red" key={i}>
            {r.name} · {r.error}
          </div>
        ))}
        {recommendations.length > 0 && (
          <div className="misconception">
            <Sparkles />
            <div>
              <small>NEXT RECOMMENDED TESTS</small>
              {recommendations.map((rec, i) => (
                <p key={i}>{rec}</p>
              ))}
            </div>
          </div>
        )}
      </div>
      <div className="panel pad">
        <h3>Evidence by candidate</h3>
        {p.mutants.map(([x, , , , note], i) => {
          const skip = trivial.includes(i),
            list = skip
              ? rows.filter(
                  (r) => r.type === "sample" && r.cells[i]?.v !== "AC",
                )
              : kills(i),
            c = list[0]?.cells[i],
            targetExplain = list[0]?.note || note;
          return (
            <div className="finding" key={i}>
              <div className="bar">
                <strong>{x}</strong>
                <em>
                  {skip
                    ? "Trivial"
                    : c
                      ? "Killed by " + list.length + " test(s)"
                      : "Survived"}
                </em>
              </div>
              {targetExplain && <sub>{targetExplain}</sub>}
              <div className="bar links">
                {list.map((r) => (
                  <button
                    key={rows.indexOf(r)}
                    onClick={() => inspect(rows.indexOf(r), i)}
                  >
                    {r.name}
                    <code className={r.cells[i].v}>{r.cells[i].v}</code>
                    <ChevronRight />
                  </button>
                ))}
              </div>
              {c && !skip && (
                <details>
                  <summary>
                    {c.min ? "Minimized counterexample" : "Failing input"} ·{" "}
                    {(c.min || list[0]).raw.length} chars
                  </summary>
                  <Comparison
                    test={c.min || list[0]}
                    result={c.min || c}
                    custom={p.custom}
                  />
                </details>
              )}
            </div>
          );
        })}
      </div>
    </>
  );
}
