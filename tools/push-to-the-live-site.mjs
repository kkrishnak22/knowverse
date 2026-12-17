// Put the work on GitHub and the live site in one go, printing only what matters:
//   npm run ship -- "Box Lab: what changed"
// It runs the checks (stops if any fail), commits everything with that message and the co-author
// line, pushes to main, then waits for the GitHub Pages deploy and says whether the live site has it.
// Used by the push-to-the-live-site skill, so a push costs one short command, not a page of git.

import { execSync } from 'node:child_process';

const REPOSITORY = 'kkrishnak22/knowverse';
const LIVE_SITE = 'https://kkrishnak22.github.io/knowverse/';
const CO_AUTHOR = 'Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>';
const LONGEST_WAIT_FOR_THE_DEPLOY = 8 * 60 * 1000;
const TIME_BETWEEN_LOOKS = 15 * 1000;

const run = (command) => execSync(command, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
const say = (words) => console.log(words);
const waitFor = (time) => new Promise((done) => setTimeout(done, time));

const message = process.argv.slice(2).join(' ').trim();
if (!message) {
  say('Usage: npm run ship -- "what changed, in one line"');
  process.exit(1);
}

function checkEverything() {
  try {
    const output = run('npm run check');
    say(`checks: ${output.match(/# pass \d+/)?.[0] || 'passed'}`);
  } catch (failed) {
    const lines = `${failed.stdout}`.split('\n').filter((line) => /^not ok|^# (pass|fail)/.test(line));
    say(`checks FAILED, nothing pushed:\n${lines.join('\n')}`);
    process.exit(1);
  }
}

function commitAndPush() {
  if (!run('git status --porcelain')) say('nothing new to commit');
  else {
    run('git add -A');
    execSync('git commit -q -F -', { input: `${message}\n\n${CO_AUTHOR}\n`, stdio: ['pipe', 'ignore', 'ignore'] });
    say(`committed: ${run('git log --oneline -1')}`);
  }
  run('git push -q origin main');
  say('pushed to main');
  return run('git rev-parse HEAD');
}

/** The newest deploy run for this commit, from GitHub's public list of runs. */
async function deployOf(commit) {
  const answer = await fetch(`https://api.github.com/repos/${REPOSITORY}/actions/runs?head_sha=${commit}&per_page=5`);
  if (!answer.ok) return null;
  const { workflow_runs: runs = [] } = await answer.json();
  return runs[0] || null;
}

async function waitForTheLiveSite(commit) {
  const givingUpAt = Date.now() + LONGEST_WAIT_FOR_THE_DEPLOY;
  while (Date.now() < givingUpAt) {
    await waitFor(TIME_BETWEEN_LOOKS);
    const deploy = await deployOf(commit);
    if (deploy?.status !== 'completed') continue;
    say(deploy.conclusion === 'success' ? `live: ${LIVE_SITE}` : `deploy ${deploy.conclusion}: ${deploy.html_url}`);
    return;
  }
  say(`deploy still running after 8 minutes: https://github.com/${REPOSITORY}/actions`);
}

checkEverything();
const commit = commitAndPush();
await waitForTheLiveSite(commit);
