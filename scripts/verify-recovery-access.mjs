import { execFileSync } from 'node:child_process';

// Run after an independent recovery sign-in. Only read repository metadata.
const repository = 'yudhna25/finshield-ai-momo-techday-2026';
try {
  const output = execFileSync('gh', [
    'repo', 'view', 'github.com/' + repository,
    '--json', 'nameWithOwner,isPrivate,viewerPermission',
  ], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], timeout: 20000 });
  const repo = JSON.parse(output);
  if (repo.nameWithOwner?.toLowerCase() === repository &&
      repo.isPrivate === true && repo.viewerPermission === 'ADMIN') {
    console.log('PASS: current GitHub session has ADMIN on the private FinShield repository.');
  } else {
    console.error('FAIL: repository identity, private visibility or ADMIN permission did not match.');
    process.exitCode = 1;
  }
} catch {
  console.error('UNVERIFIED: check GitHub CLI installation, recovery account sign-in and network access.');
  process.exitCode = 2;
}
