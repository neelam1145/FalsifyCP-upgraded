export function* proposals(raw) {
  raw = raw.replace(/\r\n/g, "\n");
  const lines = raw.trim().split("\n"),
    head = lines[0].trim().split(/\s+/).map(Number);
  function* cut(list, render) {
    for (
      let size = Math.ceil(list.length / 2);
      size >= 1;
      size = Math.floor(size / 2)
    )
      for (let i = 0; i < list.length; i += size)
        yield render(list.slice(0, i).concat(list.slice(i + size)));
  }
  for (let k = head.length - 1; k >= 0; k--) {
    const n = head[k];
    if (!Number.isInteger(n) || n < 1) continue;
    const render = (groups, sep = "\n") =>
      [
        head.map((v, i) => (i === k ? groups.length : v)).join(" "),
        groups.join(sep),
      ].join("\n");
    if (lines.length === 2 && lines[1].trim().split(/\s+/).length === n)
      yield* cut(lines[1].trim().split(/\s+/), (g) => render(g, " "));
    if (n <= lines.length - 1) {
      let pos = 1,
        groups = [];
      while (pos < lines.length && groups.length < n) {
        const len = Number(lines[pos]);
        if (!Number.isInteger(len) || len < 1) break;
        const count =
          lines[pos + 1]?.trim().split(/\s+/).length === len ? 1 : len;
        groups.push(lines.slice(pos, pos + count + 1).join("\n"));
        pos += count + 1;
      }
      if (pos === lines.length && groups.length === n)
        yield* cut(groups, (g) => render(g));
      if ((lines.length - 1) % n === 0) {
        const d = (lines.length - 1) / n;
        yield* cut(
          Array.from({ length: n }, (_, i) =>
            lines.slice(1 + i * d, 1 + i * d + d).join("\n"),
          ),
          (g) => render(g),
        );
      }
    }
  }
  if (lines.length > 1) yield* cut(lines, (g) => g.join("\n"));
  for (const m of raw.matchAll(/-?\d+/g))
    for (const x of [0, 1, Math.trunc(+m[0] / 2)])
      if (Math.abs(x) < Math.abs(+m[0]))
        yield raw.slice(0, m.index) + x + raw.slice(m.index + m[0].length);
}
export async function shrink(raw, probe) {
  const seen = new Set([raw]);
  outer: while (seen.size <= 40) {
    for (const s of proposals(raw)) {
      if (seen.has(s)) continue;
      if (seen.size > 40) break outer;
      seen.add(s);
      if (await probe(s)) {
        raw = s;
        continue outer;
      }
    }
    break;
  }
  return raw;
}
