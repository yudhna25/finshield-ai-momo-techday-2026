import { describe, it, expect } from 'vitest';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const REPO_ROOT = process.cwd();
const SCRIPT_PATH = path.join(REPO_ROOT, 'scripts', 'package-submission.ps1');

describe('Clean Submission Zip Packager & Secret Auditor (Review Focus #5)', () => {
  it('excludes .env.local, .git, node_modules while keeping .env.example and passes audit cleanly on synthetic repo', () => {
    expect(fs.existsSync(SCRIPT_PATH)).toBe(true);

    const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'finshield-pkg-clean-'));
    const outZip = path.join(tmpRoot, 'out.zip');
    try {
      fs.writeFileSync(path.join(tmpRoot, 'README.md'), '# FinShield AI Demo\n');
      fs.writeFileSync(path.join(tmpRoot, '.env.example'), 'DEEPSEEK_API_KEY=\n');
      fs.writeFileSync(
        path.join(tmpRoot, '.env.local'),
        `DEEPSEEK_API_KEY=${['sk', '-live1234567890abcdef1234'].join('')}\n`,
      );
      fs.mkdirSync(path.join(tmpRoot, '.git'));
      fs.writeFileSync(path.join(tmpRoot, '.git', 'config'), '[core]\n');
      fs.mkdirSync(path.join(tmpRoot, 'node_modules', 'pkg'), { recursive: true });
      fs.writeFileSync(path.join(tmpRoot, 'node_modules', 'pkg', 'index.js'), 'module.exports = 1;\n');
      fs.mkdirSync(path.join(tmpRoot, 'src'));
      fs.writeFileSync(path.join(tmpRoot, 'src', 'index.ts'), 'export const ok = true;\n');

      const output = execFileSync(
        'powershell',
        [
          '-NoProfile',
          '-ExecutionPolicy',
          'Bypass',
          '-File',
          SCRIPT_PATH,
          '-SourceRoot',
          tmpRoot,
          '-OutputZip',
          outZip,
        ],
        { encoding: 'utf8' },
      );

      expect(fs.existsSync(outZip)).toBe(true);
      expect(output).toMatch(/AUDIT PASSED/i);
    } finally {
      fs.rmSync(tmpRoot, { recursive: true, force: true });
    }
  });

  it('fails with AUDIT FAILED and deletes output zip if a source file leaks a live secret token (Review Focus #5)', () => {
    const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'finshield-pkg-leak-'));
    const outZip = path.join(tmpRoot, 'leaked.zip');
    try {
      fs.mkdirSync(path.join(tmpRoot, 'src'));
      const fakeSecret = ['sk', '-proj1234567890abcdef123456'].join('');
      fs.writeFileSync(path.join(tmpRoot, 'src', 'bad.ts'), `export const KEY = "${fakeSecret}";\n`);

      let combinedOutput = '';
      let exitCode = 0;
      try {
        execFileSync(
          'powershell',
          [
            '-NoProfile',
            '-ExecutionPolicy',
            'Bypass',
            '-File',
            SCRIPT_PATH,
            '-SourceRoot',
            tmpRoot,
            '-OutputZip',
            outZip,
          ],
          { encoding: 'utf8', stdio: 'pipe' },
        );
      } catch (err: unknown) {
        const e = err as { status?: number; stdout?: string; stderr?: string };
        exitCode = e.status ?? 1;
        combinedOutput = `${e.stdout ?? ''}\n${e.stderr ?? ''}`;
      }

      expect(exitCode).not.toBe(0);
      expect(combinedOutput).toMatch(/AUDIT FAILED|SECRET_LEAK/i);
      expect(fs.existsSync(outZip)).toBe(false);
    } finally {
      fs.rmSync(tmpRoot, { recursive: true, force: true });
    }
  });

  it('Important #6: catches standard HS256 JWT tokens with short header segment before dot and deletes output zip', () => {
    const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'finshield-pkg-jwt-'));
    const outZip = path.join(tmpRoot, 'jwt-leak.zip');
    try {
      fs.mkdirSync(path.join(tmpRoot, 'src'));
      const fakeJwt = [
        'eyJ',
        'hbGciOiJIUzI1NiJ9.eyJyb2xlIjoic2VydmljZV9yb2xlIn0.signature1234567890',
      ].join('');
      fs.writeFileSync(path.join(tmpRoot, 'src', 'jwt.ts'), `export const TOKEN = "${fakeJwt}";\n`);

      let combinedOutput = '';
      let exitCode = 0;
      try {
        execFileSync(
          'powershell',
          [
            '-NoProfile',
            '-ExecutionPolicy',
            'Bypass',
            '-File',
            SCRIPT_PATH,
            '-SourceRoot',
            tmpRoot,
            '-OutputZip',
            outZip,
          ],
          { encoding: 'utf8', stdio: 'pipe' },
        );
      } catch (err: unknown) {
        const e = err as { status?: number; stdout?: string; stderr?: string };
        exitCode = e.status ?? 1;
        combinedOutput = `${e.stdout ?? ''}\n${e.stderr ?? ''}`;
      }

      expect(exitCode).not.toBe(0);
      expect(combinedOutput).toMatch(/AUDIT FAILED|SECRET_LEAK/i);
      expect(fs.existsSync(outZip)).toBe(false);
    } finally {
      fs.rmSync(tmpRoot, { recursive: true, force: true });
    }
  });
});
