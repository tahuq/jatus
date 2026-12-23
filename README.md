# jatus

jatus checks locale JSON files for empty or unfinished translations: a small TypeScript CLI tool with no dependencies that exits non-zero when it finds any.

Walks a nested translation JSON file and reports empty values, leftover TODO markers and broken placeholders.

## Install

```sh
git clone https://github.com/tahuq/jatus
cd jatus
```

It needs Node.js 22.18 or newer, which runs TypeScript directly; the whole tool is `index.ts`.

## Usage

```sh
node index.ts sample.json
```

Pass several files at once, or `-` to read standard input. From your own code:

```ts
import { readFileSync } from "node:fs";
import { check } from "./index.ts";

for (const f of check(readFileSync("sample.json", "utf8"))) console.log(f.line, f.message);
```

## What it checks

- An empty string value.
- A value that still contains `TODO`, `FIXME` or `XXX`.
- A value whose `{` and `}` placeholder braces do not balance.

## Options

| Option | Effect |
|---|---|
| `--json` | print one JSON object per finding |
| `--quiet` | print nothing; only set the exit status |
| `--max N` | stop after N findings |

## Example

Running it on the `sample.json` file in this repository prints:

```text
sample.json:4: nav.about is empty
sample.json:8: cart.total has unbalanced placeholder braces
sample.json:9: cart.empty still has a TODO marker
```

## Exit status

`0` when nothing is found, `1` when there are findings, `2` when a file cannot be read.

## Use in CI

Run `node index.ts <files>` as a build step. The job fails when jatus finds empty or unfinished translations in your locale JSON files, and the log shows each file and line. Add `--json` if another tool reads the output.

## Design

- Findings are sorted by line, so two runs over the same input print the same report.
- Findings go to standard output and errors to standard error.
- No network access, no configuration file and no dependencies; flags only.

## FAQ

**Does it change my files?**
No. jatus only reads its input and never writes to it.

**Can it check many files at once?**
Yes. Pass them all on the command line; the exit status covers the whole run.

## Background

Most i18n libraries show the key or an empty string when a translation is blank. Translators often leave TODO markers that ship to production unnoticed. A broken placeholder such as {count makes ICU MessageFormat throw at render time. Nested keys are joined with dots by most loaders, as in nav.home.title. Placeholder names must match between locales, or the value renders with a raw brace.

## Limitations

It checks one locale at a time and does not compare locales.

## License

MIT. See [LICENSE](LICENSE).
