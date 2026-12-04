// Recomputes the Status column of tasks/README.md so that task PRs never edit it.
//   done   = main contains a merge of branch task/<ID>-… or a commit whose subject starts with "<ID>:"
//   review = an open PR exists from a branch named task/<ID>-…  (needs GITHUB_TOKEN + GITHUB_REPOSITORY)
//   todo   = everything else ("in progress" is kept if someone wrote it by hand)
// Usage: node tools/task-status.mjs [--ref origin/main]
import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";

const BOARD = "tasks/README.md";
const refArg = process.argv.indexOf("--ref");
const ref = refArg > -1 ? process.argv[refArg + 1] : "HEAD";

const subjects = execFileSync("git", ["log", "--format=%s", ref], { encoding: "utf8" }).split("\n");

function isDone(id) {
  return subjects.some(
    (s) => s.startsWith(`${id}:`) || new RegExp(`^Merge pull request #\\d+ from \\S+/task/${id}-`).test(s),
  );
}

async function openTaskBranches() {
  const token = process.env.GITHUB_TOKEN;
  const repo = process.env.GITHUB_REPOSITORY;
  if (!token || !repo) return null;
  const ids = new Set();
  for (let page = 1; page < 10; page++) {
    const res = await fetch(
      `https://api.github.com/repos/${repo}/pulls?state=open&per_page=100&page=${page}`,
      {
        headers: { authorization: `Bearer ${token}`, accept: "application/vnd.github+json" },
      },
    );
    if (!res.ok) throw new Error(`GitHub API ${res.status}`);
    const prs = await res.json();
    for (const pr of prs) {
      const m = /^task\/(P\d-\d\d)-/.exec(pr.head.ref);
      if (m) ids.add(m[1]);
    }
    if (prs.length < 100) break;
  }
  return ids;
}

const open = await openTaskBranches();
const lines = readFileSync(BOARD, "utf8").split("\n");
let changed = 0;
const out = lines.map((line) => {
  const m = /^\|\s*(P\d-\d\d)\s*\|/.exec(line);
  if (!m) return line;
  const cells = line.split("|");
  // cells: ["", id, task, deps, size, difficulty, status, ""]
  const current = cells[6].trim();
  let next = current;
  if (isDone(m[1])) next = "done";
  else if (open && open.has(m[1])) next = "review";
  else if (open && current === "review") next = "todo"; // PR closed without merge
  if (next !== current) {
    changed++;
    cells[6] = ` ${next} `;
  }
  return cells.join("|");
});
writeFileSync(BOARD, out.join("\n"));
console.log(
  `task board: ${changed} status change(s)${open ? "" : " (open PRs not checked: no GITHUB_TOKEN)"}`,
);
