import React, { useState, useEffect, useRef } from "react";
import {
  Search,
  ChevronDown,
  ChevronRight,
  Terminal,
  Check,
  ArrowUpRight,
  Settings2,
  X,
  WrapText,
  CornerDownLeft,
} from "lucide-react";
import { parts } from "./engine";
export function Logo() {
  return (
    <svg viewBox="0 0 32 32" aria-hidden>
      <path
        fill="currentColor"
        d="M3 4h26l-4 6H11l-2 4h13l-4 6H6l-4 7V17l4-7H0z"
      />
      <path fill="#fff" d="m19 23 6-9h6l-9 14h-7z" />
    </svg>
  );
}
export function Console({ p, verified, actual, edit }) {
  const [collapsed, toggle] = useState(false),
    [sample, choose] = useState(0);
  const inputs = parts(p.sample),
    idx = Math.min(sample, Math.max(inputs.length - 1, 0));
  return (
    <div className="console">
      <div className="bar">
        <button onClick={() => toggle(!collapsed)} aria-expanded={!collapsed}>
          <Terminal />
          Sample console{collapsed ? <ChevronRight /> : <ChevronDown />}
        </button>
        {inputs.length > 1 && (
          <select
            aria-label="Preview sample"
            value={idx}
            onChange={(e) => choose(+e.target.value)}
          >
            {inputs.map((_, i) => (
              <option key={i} value={i}>
                #{i + 1}
              </option>
            ))}
          </select>
        )}
        {verified && (
          <span>
            <Check />
            {p.answer.trim() ? "Verified" : "Executed"}
          </span>
        )}
        <button className="push" onClick={edit}>
          Edit samples <ArrowUpRight />
        </button>
      </div>
      {!collapsed && (
        <div className="ports">
          {[
            ["Input", inputs[idx]],
            ["Expected", parts(p.answer)[idx]],
            ...(actual.length ? [["Actual", actual[idx]?.expected]] : []),
          ].map(([label, value]) => (
            <div key={label}>
              <small>{label}</small>
              <pre>{value?.slice(0, 5000) || "—"}</pre>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
export function Palette({ items, close }) {
  const [query, Q] = useState(""),
    [active, A] = useState(0);
  const matches = items.filter(([name]) =>
    name.toLowerCase().includes(query.toLowerCase()),
  );
  const ref = useRef(null);
  useEffect(() => {
    ref.current.showModal();
    ref.current.querySelector("input").focus();
  }, []);
  useEffect(() => {
    ref.current.querySelector(".on")?.scrollIntoView({ block: "nearest" });
  }, [active]);
  function run(i) {
    if (matches[i]) {
      close();
      matches[i][1]();
    }
  }
  return (
    <dialog
      ref={ref}
      onCancel={close}
      className="history palette"
      aria-label="Command menu"
      onKeyDown={(e) => {
        if (e.key === "Enter") {
          e.preventDefault();
          run(active);
        }
        if (e.key === "ArrowUp" || e.key === "ArrowDown") {
          e.preventDefault();
          A(
            Math.max(
              0,
              Math.min(
                matches.length - 1,
                active + (e.key === "ArrowDown" ? 1 : -1),
              ),
            ),
          );
        }
      }}
    >
      <div className="bar">
        <Search />
        <input
          aria-label="Search commands"
          placeholder="Search problems and actions…"
          value={query}
          onChange={(e) => {
            Q(e.target.value);
            A(0);
          }}
        />
        <button onClick={close}>Esc</button>
      </div>
      {matches.map(([name], i) => (
        <button
          key={i}
          className={active === i ? "on" : ""}
          onFocus={() => A(i)}
          onClick={() => run(i)}
        >
          {name}
          {active === i && <CornerDownLeft className="push" />}
        </button>
      ))}
      {!matches.length && <p>No matching problems or actions.</p>}
    </dialog>
  );
}
export function Preferences({ prefs, update, close }) {
  const ref = useRef(null);
  useEffect(() => {
    ref.current.showModal();
  }, []);
  return (
    <dialog
      ref={ref}
      onCancel={close}
      className="history preferences"
      aria-label="Workbench settings"
    >
      <div className="bar">
        <Settings2 />
        <strong>Workbench settings</strong>
        <button className="push" aria-label="Close settings" onClick={close}>
          <X />
        </button>
      </div>
      <label>
        Editor font size
        <select
          value={prefs.size}
          onChange={(e) => update({ ...prefs, size: +e.target.value })}
        >
          {[12, 13, 14, 15, 16, 18].map((n) => (
            <option value={n} key={n}>
              {n} px
            </option>
          ))}
        </select>
      </label>
      <label>
        Interface density
        <select
          value={prefs.density}
          onChange={(e) => update({ ...prefs, density: e.target.value })}
        >
          <option value="normal">Comfortable</option>
          <option value="compact">Compact</option>
        </select>
      </label>
      <label className="switch">
        <WrapText />
        Wrap long lines
        <input
          type="checkbox"
          checked={prefs.wrap}
          onChange={(e) => update({ ...prefs, wrap: e.target.checked })}
        />
      </label>
      <p>Preferences are saved in this browser.</p>
      <button className="primary" onClick={close}>
        Done
      </button>
    </dialog>
  );
}
