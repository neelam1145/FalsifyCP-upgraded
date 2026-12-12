import { loadPyodide } from "/py/pyodide.mjs";
const py = await loadPyodide({ indexURL: "/py/" });
postMessage("ready");
onmessage = ({ data: [code, input] }) => {
  const g = py.toPy({ source: code, raw: input });
  try {
    postMessage({
      v: "AC",
      out: py.runPython(
        `
import sys,io
old=sys.stdin,sys.stdout
sys.stdin=io.StringIO(raw)
sys.stdout=buf=io.StringIO()
try:
    try: exec(source,{'__name__':'__main__'})
    except SystemExit as e:
        if e.code: raise
finally:
    sys.stdin,sys.stdout=old
buf.getvalue()
`,
        { globals: g },
      ),
    });
  } catch (e) {
    postMessage({ v: "RE", out: e.message.trim().split("\n").at(-1) });
  } finally {
    g.destroy();
  }
};
