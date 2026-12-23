#!/usr/bin/env node
// jatus: Walks a nested translation JSON file and reports empty values, leftover TODO markers and broken placeholders.
// Usage: node index.ts [--json] [--quiet] [--max N] FILE [FILE ...]
// Exit status: 0 nothing found, 1 findings, 2 a file could not be read.
// Needs Node.js 22.18 or newer (runs TypeScript directly). MIT License. See LICENSE.
import { readFileSync } from "node:fs";
import { dirname } from "node:path";
import { pathToFileURL } from "node:url";

export type Finding = { line: number; message: string };

export function check(text: string, base = "."): Finding[] {
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch (e) {
    return [{ line: 1, message: `not valid JSON: ${(e as Error).message}` }];
  }
  const lines = text.split(/\r?\n/);
  const lineOf = (key: string) => lines.findIndex((l) => l.includes(`"${key}"`)) + 1 || 1;
  const out: Finding[] = [];
  const walk = (node: unknown, path: string[]) => {
    if (typeof node === "string") {
      const key = path.join(".");
      const line = lineOf(path[path.length - 1]);
      if (!node.trim()) out.push({ line, message: `${key} is empty` });
      else if (/\b(TODO|FIXME|XXX)\b/.test(node)) out.push({ line, message: `${key} still has a TODO marker` });
      if ((node.match(/{/g) ?? []).length !== (node.match(/}/g) ?? []).length) {
        out.push({ line, message: `${key} has unbalanced placeholder braces` });
      }
    } else if (node && typeof node === "object") {
      for (const [k, v] of Object.entries(node)) walk(v, [...path, k]);
    }
  };
  walk(data, []);
  return out;
}

export function main(argv: string[]): number {
  const files: string[] = [];
  let json = false;
  let quiet = false;
  let max = 0;
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--json") json = true;
    else if (a === "--quiet") quiet = true;
    else if (a === "--max") max = Number(argv[++i] ?? "0");
    else files.push(a);
  }
  if (files.length === 0 || Number.isNaN(max)) {
    console.error("usage: node index.ts [--json] [--quiet] [--max N] FILE [FILE ...]");
    return 2;
  }
  let total = 0;
  for (const f of files) {
    let text: string;
    try {
      text = readFileSync(f === "-" ? 0 : f, "utf8");
    } catch (e) {
      console.error(`jatus: ${f}: ${(e as Error).message}`);
      return 2;
    }
    const found = check(text, f === "-" ? "." : dirname(f));
    found.sort((x, y) => x.line - y.line || (x.message < y.message ? -1 : x.message > y.message ? 1 : 0));
    for (const x of found) {
      total++;
      if (!quiet) console.log(json ? JSON.stringify({ file: f, line: x.line, message: x.message }) : `${f}:${x.line}: ${x.message}`);
      if (max && total >= max) return 1;
    }
  }
  return total ? 1 : 0;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  process.exitCode = main(process.argv.slice(2));
}
