// Fails when a file has more than 50 lines of code. Blank lines and comments are free.
import { globSync, readFileSync } from "node:fs";

const LINES = 50;
const WIDTH = 140; // so that lines are not joined to get under the limit

const problems = [];
for (const file of globSync("{src,test,scripts,public}/**/*.{ts,js,mjs,css}")) {
  const lines = readFileSync(file, "utf8").split("\n");
  const code = lines.filter((line) => !/^\s*(\/\/|\/?\*|$)/.test(line));
  if (code.length > LINES) problems.push(`${file}: ${code.length} lines of code, ${LINES} at most`);
  if (file.endsWith(".css")) continue;
  lines.forEach(
    (line, i) => line.length > WIDTH && problems.push(`${file}:${i + 1}: ${line.length} characters, ${WIDTH} at most`),
  );
}
if (problems.length) {
  console.error(`${problems.join("\n")}\n\nSplit by what the parts do, one responsibility per file.`);
  process.exit(1);
}
