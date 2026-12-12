import React, { useState as state, useEffect } from "react";
import { createFileRoute } from "@tanstack/react-router";
import {
  Files,
  Search,
  Settings2,
  CalendarRange,
  Sigma,
  ListOrdered,
  PanelLeft,
  FileCode2,
  Menu,
  X,
  CheckCircle2,
  Braces,
  FlaskConical,
  ChartNoAxesColumn,
  Plus,
  Layers,
  Clock,
  HardDrive,
  ChevronRight,
  Sparkles,
  Play,
  FileText,
  CodeXml,
  Copy,
  Maximize2,
  Download,
  RotateCcw,
  Check,
  Terminal,
  FolderOpen,
  History,
  Square,
  ShieldCheck,
  ArrowLeft,
  Minimize2,
  Trash2,
} from "lucide-react";
import { Console, Palette, Preferences, Logo } from "../Workbench";
import { EditorView } from "@codemirror/view";
import CodeMirror from "@uiw/react-codemirror";
import { python } from "@codemirror/lang-python";
import { Changes, Lab, Report, RunHistory } from "../Evidence";
import { record } from "../history";
import { demos, base } from "../data";
import {
  boot,
  audit,
  cancel,
  parts,
  sha256Hex,
  buildAuditSummary,
} from "../engine";
import { analyze, sync, restore } from "../cloud";
export const Route = createFileRoute("/")({ component: App });
const extensions = [python()],
  wrapped = [...extensions, EditorView.lineWrapping];
const tabs = ["Studio", "Blueprint", "Lab", "Report"],
  icons = [Files, Braces, FlaskConical, ChartNoAxesColumn];
function Editor({ value, onChange, wrap }) {
  return (
    <CodeMirror
      theme="dark"
      extensions={wrap ? wrapped : extensions}
      value={value}
      onChange={onChange}
      height="100%"
      basicSetup={{ foldGutter: false }}
    />
  );
}
function App() {
  const [menu, MenuOpen] = state(false),
    [drawer, Drawer] = state(false),
    [settings, Settings] = state(false),
    [actual, Actual] = state([]),
    [prefs, Prefs] = state({ wrap: false, size: 13, density: "normal" });
  useEffect(() => {
    try {
      const saved = localStorage.getItem("fcp-ui");
      if (saved) Prefs(JSON.parse(saved));
    } catch {}
  }, []);
  function update(next) {
    Prefs(next);
    try {
      localStorage.setItem("fcp-ui", JSON.stringify(next));
    } catch {
      M("Could not store preferences");
    }
  }
  const inspecting = React.useRef(false);
  const [projects, save] = state(demos),
    [idx, select] = state(0),
    [step, go] = state(0),
    [tab, T] = state(0),
    [file, F] = state("code"),
    [full, zoom] = state(false),
    [ready, R] = state(0),
    [rows, set] = state([]),
    [trivial, mark] = state([]),
    [busy, B] = state(""),
    [msg, M] = state(""),
    [focus, P] = state([0, 0]),
    [copied, C] = state(false),
    [loaded, L] = state(false),
    [history, H] = state(false),
    [snapshot, V] = state(null),
    [run, U] = state(null),
    [verified, W] = state(""),
    [opened, O] = state({}),
    [done, D] = state(false);
  useEffect(() => {
    const key = (e) => {
      if (e.key === "Escape") {
        Drawer(false);
        if (!settings && !menu) zoom(false);
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        if (!busy && !history && !settings) MenuOpen(!menu);
      }
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [menu, busy, settings, history]);
  useEffect(() => {
    const v2 = localStorage.getItem("fcp-v2");
    if (v2) save(JSON.parse(v2));
    else {
      const legacy = localStorage.getItem("fcp");
      if (legacy) {
        try {
          const parsed = JSON.parse(legacy);
          if (Array.isArray(parsed) && parsed.length > demos.length) {
            save([...demos, ...parsed.slice(demos.length)]);
          }
        } catch {}
      } else if (navigator.onLine)
        restore()
          .then((items) => {
            if (items.length)
              save((prev) => {
                const all = [...prev];
                for (const { id, spec } of items) {
                  while (all.length <= id) all.push(base);
                  all[id] = spec;
                }
                return all;
              });
          })
          .catch(() => {});
    }
    L(true);
    if (import.meta.env.PROD) navigator.serviceWorker?.register("/sw.js");
    return boot(R);
  }, []);
  useEffect(() => {
    if (loaded)
      try {
        localStorage.setItem("fcp-v2", JSON.stringify(projects));
      } catch {
        M("Browser storage full");
      }
  }, [projects, loaded]);
  const p = snapshot || projects[idx],
    edit = (o) => {
      if (
        ["code", "statement", "format", "constraints"].some((k) => k in o) &&
        !("mutants" in o)
      )
        o.reanalyze = true;
      save(projects.map((x, i) => (i === idx ? { ...x, ...o } : x)));
      clear();
    },
    clear = () => {
      set([]);
      U(null);
      W("");
      Actual([]);
      inspecting.current = false;
      mark([]);
      D(false);
      M("");
      P([0, 0]);
    };
  function open(i) {
    Drawer(false);
    O({});
    select(i);
    V(null);
    go(0);
    clear();
    T(0);
    F("code");
  }
  function field(key, label, h) {
    return (
      <label>
        {label}
        {h ? (
          <textarea
            style={{ height: h }}
            value={p[key]}
            onChange={(e) => edit({ [key]: e.target.value })}
          />
        ) : (
          <input
            value={p[key]}
            onChange={(e) => edit({ [key]: e.target.value })}
          />
        )}
      </label>
    );
  }
  function navigate(i) {
    Drawer(false);
    zoom(false);
    if (snapshot && i < 2) {
      V(null);
      clear();
    }
    go(i);
  }
  function reopen(x) {
    H(false);
    clear();
    V(x.p);
    U(x);
    set(x.rows);
    mark(x.trivial);
    D(true);
    go(2);
  }
  async function verify() {
    B("Checking…");
    M("");
    W("");
    try {
      Actual([]);
      await audit(p, (r) => Actual(r), true);
      W(
        p.answer.trim()
          ? "All sample answers verified"
          : "Inputs accepted · no expected outputs supplied",
      );
    } catch (e) {
      M(e.message);
    } finally {
      B("");
    }
  }
  async function act() {
    M("");
    try {
      if (step === 0) {
        if (!Number.isInteger(p.ms) || p.ms < 1)
          throw Error("Enter a positive time limit in milliseconds.");
        if (!p.code.trim() || !p.sample.trim())
          throw Error("Add a solution and sample input first.");
        if ((!p.mutants.length || p.reanalyze) && navigator.onLine) {
          B("Analyzing…");
          try {
            const result = await analyze({ data: p });
            edit({
              ...result,
              mutants: [...result.mutants, ...p.mutants.filter((x) => x[3])],
              gens: [...result.gens, ...p.gens.filter((x) => x[3])],
              reanalyze: false,
            });
          } catch {
            M("AI unavailable. Review or edit the current blueprint manually.");
          }
        }
        if (!navigator.onLine && (!p.mutants.length || p.reanalyze))
          M("Offline · Review the blueprint manually before running.");
        go(1);
      } else if (step === 3) await pack();
      else {
        clear();
        go(2);
        B("Running…");
        const at = Date.now();
        let latest, excluded;
        await audit(p, (r, t) => {
          if (!inspecting.current) {
            const j = r.findIndex((row) => row.cells.some((c) => c?.active));
            if (j >= 0) P([j, r[j].cells.findIndex((c) => c?.active)]);
          }
          latest = r;
          excluded = t;
          set(r);
          mark(t);
        });
        D(true);
        const eligible = p.mutants.length - excluded.length;
        const caught = p.mutants.filter(
          (_, i) =>
            !excluded.includes(i) &&
            latest.some((r) => r.cells[i] && r.cells[i].v !== "AC"),
        ).length;
        const entry = {
          idx,
          p,
          rows: latest,
          trivial: excluded,
          at,
          duration: ((Date.now() - at) / 1000).toFixed(2),
          rate: eligible ? Math.round((caught / eligible) * 100) + "%" : "—",
        };
        B("Saving…");
        try {
          entry.id = await record(entry);
        } catch {
          M(
            "Could not store this run in browser history. Export the ZIP to keep the evidence.",
          );
        }
        U(entry);
        if (!inspecting.current) {
          let best = 0;
          for (const [j, r] of latest.entries()) {
            r.cells.forEach((c, i) => {
              if (!c || c.v === "AC") return;
              const score = excluded.includes(i)
                ? 1
                : 2 +
                  Math.max(
                    0,
                    r.raw.length - (c.min?.raw.length ?? r.raw.length),
                  );
              if (score > best) {
                P([j, i]);
                best = score;
              }
            });
          }
        }
        try {
          if (!snapshot && navigator.onLine)
            await sync({ data: { idx, p, rows: latest } });
        } catch {
          M("Cloud sync failed. Results remain local.");
        }
      }
    } catch (e) {
      if (step === 1 || step === 2) cancel();
      M(e.message);
    } finally {
      B("");
    }
  }
  const valid = p.mutants.map((_, i) => i).filter((i) => !trivial.includes(i));
  const kills = (i, old = false) =>
    rows.filter(
      (r) =>
        r.type !== "sample" &&
        (!old || r.type === "existing") &&
        r.cells[i] &&
        r.cells[i].v !== "AC",
    );
  const rate = (old) =>
    valid.length
      ? Math.round(
          (100 * valid.filter((i) => kills(i, old).length).length) /
            valid.length,
        ) + "%"
      : "—";

  async function pack() {
    const { default: JSZip } = await import("jszip");
    const z = new JSZip();
    z.file(
      "validator.py",
      p.validator + "\nimport sys\nassert not sys.stdin.read().strip()",
    );
    if (p.custom) z.file("checker.py", p.checker);
    let md =
      "# " +
      p.title +
      "\n\nExisting " +
      rate(true) +
      " → Combined " +
      rate(false) +
      "\n";
    function add(k, r) {
      z.file("tests/" + k + ".in", r.raw);
      z.file("tests/" + k + ".out", r.expected);
    }
    const digests = await Promise.all(
      rows.map((r) => (r.error ? Promise.resolve("") : sha256Hex(r.raw))),
    );
    rows.forEach((r, j) => {
      if (!r.error) {
        add(j, r);
        md +=
          "\n" +
          j +
          " " +
          r.name +
          " (" +
          r.type +
          ") · " +
          r.cells.map((c) => c.v).join(" ") +
          (digests[j] ? " · sha256:" + digests[j].slice(0, 12) : "");
      }
    });
    const { recommendations } = buildAuditSummary(p, rows, trivial);
    p.mutants.forEach(([name, , , , note], i) => {
      let r = kills(i)[0],
        c = r?.cells[i];
      md +=
        "\n\n## " +
        name +
        "\n" +
        (trivial.includes(i)
          ? "Trivial"
          : c
            ? c.v + " on " + r.name
            : "Survived");
      if (r?.note || note) md += "\nMisconception: " + (r?.note || note);
      if (c?.min) {
        add("min-" + i, c.min);
        md +=
          " · tests/min-" +
          i +
          ".in (" +
          r.raw.length +
          " -> " +
          c.min.raw.length +
          " chars)";
      }
    });
    if (recommendations.length) {
      md += "\n\n## Recommended Next Tests\n" + recommendations.map((x) => "- " + x).join("\n");
    }
    md +=
      "\n\n## Run details\n" +
      new Date(run.at).toISOString() +
      " · " +
      run.duration +
      " s · " +
      p.ms +
      " ms limit · " +
      (p.custom ? "Custom checker" : "Token comparison") +
      "\n\nColumn order: " +
      p.mutants.map((x) => x[0]).join(" | ") +
      "\n";
    rows.forEach((r, j) => {
      if (r.error)
        md += "\nExcluded " + j + " · " + r.name + " · " + r.error + "\n";
    });
    z.file("AUDIT_REPORT.md", md);
    z.file(
      "verdicts.json",
      JSON.stringify(
        {
          at: run.at,
          limit: p.ms,
          candidates: p.mutants.map((x) => x[0]),
          trivial,
          recommendations,
          tests: rows.map((r, id) => ({
            id,
            name: r.name,
            type: r.type,
            sha256: digests[id] || null,
            note: r.note || null,
            error: r.error,
            results: r.cells.map(({ v, ms, probes, steps, scale }) => ({
              v,
              ms,
              probes,
              steps,
              scale,
            })),
          })),
        },
        null,
        2,
      ),
    );
    const a = document.createElement("a");
    a.href = URL.createObjectURL(await z.generateAsync({ type: "blob" }));
    a.download = "FalsifyCP.zip";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 3000);
  }
  function addProblem() {
    save([...projects, base]);
    open(projects.length);
    zoom(false);
  }
  const commands = [
    ...tabs.map((x, i) => ["Go to " + x, () => navigate(i)]),
    ["New problem", addProblem],
    ["Run history", () => H(true)],
    ["Workbench settings", () => Settings(true)],
    ...projects.map((x, i) => [
      "Open · " + x.title,
      () => {
        zoom(false);
        open(i);
      },
    ]),
  ];
  if (step === 0 && ready > 0) commands.push(["Check samples", verify]);
  if (step === 0)
    commands.push([
      "Analyze problem",
      () => {
        zoom(false);
        act();
      },
    ]);
  if (step === 3 && done) commands.push(["Export ZIP", pack]);
  const Action = [Sparkles, Play, Play, Download][step];
  return (
    <>
      {menu && <Palette items={commands} close={() => MenuOpen(false)} />}
      {settings && (
        <Preferences
          prefs={prefs}
          update={update}
          close={() => Settings(false)}
        />
      )}
      {drawer && (
        <button
          className="scrim"
          aria-label="Close sidebar"
          onClick={() => Drawer(false)}
        />
      )}
      <aside className={drawer ? "show" : ""}>
        <div className="brand">
          <Logo />
          Falsify<span>CP</span>
          <button
            className="mobile push"
            aria-label="Hide menu"
            onClick={() => Drawer(false)}
          >
            <X />
          </button>
        </div>
        <small>WORKSPACE</small>
        {tabs.map((x, i) => {
          const I = icons[i];
          return (
            <button
              key={x}
              disabled={!!busy}
              aria-current={step === i ? "page" : undefined}
              className={step === i ? "on" : ""}
              onClick={() => navigate(i)}
            >
              <I />
              {x}
              <em>
                {(i === 0 && verified) || (i === 2 && done) ? (
                  <CheckCircle2 />
                ) : (
                  "0" + (i + 1)
                )}
              </em>
            </button>
          );
        })}
        <button
          disabled={!!busy}
          onClick={() => {
            Drawer(false);
            H(true);
          }}
        >
          <History />
          Run history
        </button>
        <hr />
        <small>
          PROBLEMS{" "}
          <button
            aria-label="New problem"
            disabled={!!busy}
            onClick={addProblem}
          >
            <Plus />
          </button>
        </small>
        {projects.map((x, i) => (
          <button
            key={i}
            disabled={!!busy}
            className={"project " + (idx === i ? "selected" : "")}
            onClick={() => open(i)}
          >
            <b className={"projectIcon pick" + i}>
              {i === 0 ? (
                <CalendarRange />
              ) : i === 1 ? (
                <Sigma />
              ) : i === 2 ? (
                <ListOrdered />
              ) : (
                <FileCode2 />
              )}
            </b>
            <div>
              {x.title}
              <sub>
                {["Greedy vs DP", "Overflow · N = 1", "O(N²) · TLE"][i] ||
                  "Custom problem"}
              </sub>
            </div>
          </button>
        ))}
        <footer>
          <button
            onClick={() => {
              Drawer(false);
              Settings(true);
            }}
          >
            <Settings2 />
            Settings
          </button>
          <button
            disabled={!!busy}
            onClick={() => {
              if (
                confirm("Reset current draft? Saved run history is retained.")
              ) {
                V(null);
                F("code");
                save(
                  projects.map((x, i) => (i === idx ? demos[idx] || base : x)),
                );
                clear();
                go(0);
              }
            }}
          >
            <RotateCcw />
            Reset problem
          </button>
          <div>
            <HardDrive /> Local workspace
          </div>
        </footer>
      </aside>
      <main
        className={prefs.density}
        style={{ "--codeSize": prefs.size + "px" }}
      >
        <header>
          <button
            className="mobile"
            aria-label="Open menu"
            onClick={() => Drawer(true)}
          >
            <Menu />
          </button>
          <div className="crumb">
            <FolderOpen /> Problems <ChevronRight />
          </div>
          <strong>{p.title}</strong>
          <button
            className="command"
            disabled={!!busy}
            aria-label="Command menu"
            onClick={() => MenuOpen(true)}
          >
            <Search />
            <div>Quick find</div>
            <kbd>⌘ K</kbd>
          </button>
          <em className={ready > 0 ? "green" : ""}>
            ●{" "}
            {ready > 0
              ? "Pyodide ready"
              : ready < 0
                ? "Worker error"
                : "Loading Python…"}
          </em>
        </header>
        {history && (
          <RunHistory idx={idx} reopen={reopen} close={() => H(false)} />
        )}
        <article>
          {snapshot && (
            <div className="bar snapshot">
              <History />
              Saved specification · {p.title}
              <button
                disabled={!!busy}
                className="push"
                onClick={() => navigate(0)}
              >
                <ArrowLeft />
                Return to draft
              </button>
            </div>
          )}
          <section>
            <div>
              <h1>
                {
                  [
                    "Problem studio",
                    "Test blueprint",
                    "Validation lab",
                    "Audit report",
                  ][step]
                }
              </h1>
              <div>
                {
                  [
                    "Define the problem, reference solution, and test cases.",
                    "Review assumptions and edit the proposed Python programs.",
                    "Select a verdict to inspect its input and output.",
                    "Compare coverage across non-trivial candidates.",
                  ][step]
                }
              </div>
            </div>
            {busy === "Running…" && (
              <button className="red" onClick={cancel}>
                <Square />
                Cancel
              </button>
            )}
            {step === 0 && (
              <button
                className="secondary"
                disabled={!!busy || ready < 1}
                onClick={verify}
              >
                <ShieldCheck />
                Check samples
              </button>
            )}
            {step === 2 && done && (
              <button onClick={() => go(3)}>
                View report <ChevronRight />
              </button>
            )}
            <button
              className="primary"
              disabled={
                !!busy ||
                (step === 3 && !done) ||
                ([1, 2].includes(step) && (!p.mutants.length || ready < 1))
              }
              onClick={act}
            >
              <Action />
              {busy ||
                ["Analyze problem", "Run audit", "Run again", "Export ZIP"][
                  step
                ]}
            </button>
          </section>
          {verified && step === 0 && (
            <p className="green" role="status">
              {verified}
            </p>
          )}
          {msg && <p className="warn">{msg}</p>}
          <div inert={busy && step < 2 ? true : undefined}>
            {step === 0 ? (
              <div className="split studio">
                <div className="panel spec">
                  <nav>
                    {["Problem", "Samples", "Existing tests"].map((x, i) => (
                      <button
                        key={x}
                        className={tab === i ? "active" : ""}
                        onClick={() => T(i)}
                      >
                        {!i && <FileText />}
                        {x}
                        {i > 0 && (
                          <code>
                            {i === 1
                              ? parts(p.sample).length
                              : p.existing
                                ? parts(p.existing).length
                                : 0}
                          </code>
                        )}
                      </button>
                    ))}
                  </nav>
                  <div className="pad">
                    {!tab ? (
                      <>
                        <div className="fields">
                          {field("title", "Problem title")}
                          <label>
                            Time limit
                            <div className="time">
                              <Clock />
                              <input
                                type="number"
                                min={1}
                                value={p.ms}
                                onChange={(e) => edit({ ms: +e.target.value })}
                              />
                              ms
                            </div>
                          </label>
                        </div>
                        {field("statement", "Problem statement", 157)}
                        {field("format", "Input format", 94)}
                        {field("constraints", "Constraints", 94)}
                        <label className="switch">
                          <input
                            type="checkbox"
                            checked={p.custom}
                            onChange={(e) => {
                              edit({ custom: e.target.checked });
                              F(e.target.checked ? "checker" : "code");
                            }}
                          />
                          Multi-answer / custom checker
                        </label>
                      </>
                    ) : tab === 1 ? (
                      <>
                        <p>
                          Separate samples with --- on its own line in both
                          fields. Keep the same order.
                        </p>
                        {field("sample", "Sample input", 210)}
                        {field("answer", "Expected output", 150)}
                      </>
                    ) : (
                      field(
                        "existing",
                        "Separate inputs with --- on its own line",
                        410,
                      )
                    )}
                  </div>
                </div>
                <div className={"panel editor " + (full ? "full" : "")}>
                  <nav>
                    <button
                      className={file === "code" ? "active" : ""}
                      onClick={() => F("code")}
                    >
                      <CodeXml />
                      {file === "code"
                        ? "Intended solution"
                        : "Back to solution"}
                    </button>
                    {p.custom && (
                      <button
                        className={file === "checker" ? "active" : ""}
                        onClick={() => F("checker")}
                      >
                        Checker
                      </button>
                    )}
                    <em>
                      <b>Py</b> Python 3
                    </em>
                    <button
                      aria-label="Copy code"
                      onClick={() => {
                        navigator.clipboard.writeText(p[file]);
                        C(true);
                        setTimeout(() => C(false), 1500);
                      }}
                    >
                      {copied ? <Check /> : <Copy />}
                    </button>
                    <button
                      aria-label="Expand editor"
                      onClick={() => zoom(!full)}
                    >
                      {full ? <Minimize2 /> : <Maximize2 />}
                    </button>
                  </nav>
                  {loaded && (
                    <Editor
                      key={file + idx}
                      wrap={prefs.wrap}
                      value={p[file]}
                      onChange={(v) => edit({ [file]: v })}
                    />
                  )}
                  {!full && (
                    <Console
                      p={p}
                      actual={actual}
                      verified={verified}
                      edit={() => T(1)}
                    />
                  )}
                  <div className="status">
                    <FileCode2 />{" "}
                    {file === "code" ? "solution.py" : "checker.py"}
                    <em>{p[file].split("\n").length} lines　 UTF-8</em>
                  </div>
                </div>
              </div>
            ) : step === 1 ? (
              <>
                <div className="panel pad ideas">
                  <h3>
                    <Sparkles />
                    Hidden assumptions
                  </h3>
                  {p.ideas.map((x) => (
                    <p key={x}>{x}</p>
                  ))}
                  {!p.ideas.length && "Manual blueprint"}
                </div>
                <div className="split">
                  {["mutants", "gens"].map((k, j) => (
                    <div key={k} className="panel pad">
                      <h3>
                        {j ? "Targeted generators" : "Candidate solutions"}{" "}
                        <code>{p[k].length}</code>
                      </h3>
                      {p[k].map(([name, code, n, , note], i) => {
                        const update = (a, b, c, d = note || "") =>
                          edit({
                            [k]: p[k].map((x, l) =>
                              l === i ? [a, b, c || null, true, d] : x,
                            ),
                          });
                        return (
                          <details
                            key={i}
                            onToggle={(e) => {
                              const value = e.currentTarget.open;
                              O((old) => ({ ...old, [k + i]: value }));
                            }}
                          >
                            <summary>
                              {name}{" "}
                              {k === "mutants" &&
                                trivial.includes(i) &&
                                "· Trivial"}
                            </summary>
                            <input
                              value={name}
                              onChange={(e) => update(e.target.value, code, n)}
                            />
                            <input
                              placeholder={
                                j
                                  ? "Target misconception (optional)"
                                  : "Flaw / assumption note (optional)"
                              }
                              value={note || ""}
                              onChange={(e) =>
                                update(name, code, n, e.target.value)
                              }
                            />
                            <textarea
                              value={code}
                              onChange={(e) => update(name, e.target.value, n)}
                            />
                            {j ? (
                              <label>
                                Stress N (optional)
                                <input
                                  type="number"
                                  value={n || ""}
                                  onChange={(e) =>
                                    update(name, code, +e.target.value)
                                  }
                                />
                              </label>
                            ) : (
                              opened[k + i] && (
                                <Changes before={p.code} after={code} />
                              )
                            )}
                            <button
                              onClick={() =>
                                edit({ [k]: p[k].filter((_, l) => i !== l) })
                              }
                            >
                              <Trash2 />
                              Remove
                            </button>
                          </details>
                        );
                      })}
                      <button
                        onClick={() =>
                          edit({
                            [k]: [
                              ...p[k],
                                [
                                  j ? "New generator" : "New candidate",
                                  j ? "print(N)" : p.code,
                                  null,
                                  true,
                                  "",
                                ],
                            ],
                          })
                        }
                      >
                        <Plus />
                        Add {j ? "generator" : "candidate"}
                      </button>
                      {j &&
                        field(
                          "validator",
                          "Validator · read stdin and assert validity",
                          200,
                        )}
                    </div>
                  ))}
                </div>
              </>
            ) : (step === 3 && !done) || !rows.length ? (
              <div className="panel pad">
                <h3>{rows.length ? "Audit incomplete" : "No results yet"}</h3>
                <p>
                  Complete an audit or open a previous run to inspect the
                  evidence.
                </p>
                <div className="bar">
                  <button disabled={!!busy} onClick={() => navigate(1)}>
                    Review blueprint <ChevronRight />
                  </button>
                  <button
                    disabled={!!busy}
                    onClick={() => {
                      Drawer(false);
                      H(true);
                    }}
                  >
                    <History />
                    Run history
                  </button>
                </div>
              </div>
            ) : step === 2 ? (
              <Lab
                {...{ p, rows, trivial, focus, busy, done, run }}
                P={(x) => {
                  inspecting.current = true;
                  P(x);
                }}
              />
            ) : (
              <Report
                {...{ p, rows, trivial, kills, valid, rate, run }}
                inspect={(j, i) => {
                  P([j, i]);
                  go(2);
                }}
              />
            )}
          </div>
        </article>
      </main>
    </>
  );
}
