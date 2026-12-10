// @vitest-environment node
import { createRequire } from 'node:module';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createHash } from 'node:crypto';
import { createServer } from 'node:http';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { gzipSync } from 'node:zlib';
import { create, extract } from 'tar';
import { describe, expect, it } from 'vitest';

interface MathGenerator {
  parse(expression: string): MathGenerator;
  compile(namespace: Record<string, unknown>): { eval(scope: Record<string, unknown>): unknown };
}

const require = createRequire(import.meta.url);
const requirePlot = createRequire(require.resolve('function-plot'));
const requireEvaluator = createRequire(requirePlot.resolve('built-in-math-eval'));
const CodeGenerator = requireEvaluator('math-codegen') as new () => MathGenerator;
const namespace = {
  factory: (value: unknown) => value,
  add: (left: number, right: number) => left + right,
  mul: (left: number, right: number) => left * right,
};

describe('plot expression dependency security', () => {
  it('keeps the lockfile on the npm registry with sha512 integrity', () => {
    const lockfile = readFileSync(join(__dirname, '../../pnpm-lock.yaml'), 'utf8');
    const tarballs = [...lockfile.matchAll(/tarball: ([^,}\s]+)/g)].map((match) => match[1]);
    expect(tarballs).toEqual([
      'https://api.github.com/repos/mauriciopoppe/math-codegen/tarball/f57134077105b9e6c10ad75fd21c8f9a7b6372ec',
    ]);
    expect(lockfile).toMatch(/integrity: sha512-[^,]+, tarball: https:\/\/api\.github\.com\//);
    expect(lockfile).not.toMatch(/integrity: sha1-/);
  });

  it('keeps array string literals as data rather than evaluating their contents', () => {
    const expression = new CodeGenerator().parse('["1 + 2"]').compile(namespace);
    expect(expression.eval({})).toEqual(['1 + 2']);
  });

  it('rejects inherited constructor access while preserving ordinary plotting expressions', () => {
    expect(new CodeGenerator().parse('1 + 2 * x').compile(namespace).eval({ x: 3 })).toBe(7);
    expect(() => new CodeGenerator().parse('constructor').compile(namespace).eval({})).toThrow(
      /is undefined/,
    );
  });
});

describe('native tooling archive compatibility', () => {
  it('preserves file extraction used by the mobile tooling', async () => {
    const directory = mkdtempSync(join(tmpdir(), 'mirrorbuddy-tar-contract-'));
    try {
      mkdirSync(join(directory, 'package'));
      writeFileSync(join(directory, 'package', 'node.h'), 'header fixture');
      writeFileSync(join(directory, 'package', 'skip.txt'), 'excluded fixture');
      const archive = join(directory, 'fixture.tar');
      await create({ cwd: directory, file: archive }, ['package']);
      const fileOutput = join(directory, 'file');
      mkdirSync(fileOutput);
      await extract({ file: archive, cwd: fileOutput });
      expect(readFileSync(join(fileOutput, 'package', 'node.h'), 'utf8')).toBe('header fixture');
    } finally {
      rmSync(directory, { recursive: true, force: true });
    }
  });

  it.each(['valid', 'altered header', 'altered late trailer'] as const)(
    'checks the complete native header download: %s',
    async (mode) => {
      const directory = mkdtempSync(join(tmpdir(), 'mirrorbuddy-native-headers-'));
      const version = '24.20.0';
      const root = `node-v${version}`;
      const header = '// node.h\n'.repeat(100000);
      const nodeLib = Buffer.from('node.lib fixture');
      const sha256 = (value: Buffer) => createHash('sha256').update(value).digest('hex');
      const server = createServer();
      try {
        mkdirSync(join(directory, root, 'include', 'node'), { recursive: true });
        writeFileSync(join(directory, root, 'include', 'node', 'node.h'), header);
        const archive = join(directory, 'headers.tar');
        await create({ cwd: directory, file: archive }, [root]);
        const archiveBytes = readFileSync(archive);
        const bytes = gzipSync(archiveBytes);
        let transferred = Buffer.from(bytes);
        if (mode === 'altered header') {
          const content = archiveBytes.indexOf(Buffer.from('// node.h'));
          if (content < 0) throw new Error('Missing header contents in archive fixture');
          archiveBytes.writeUInt8(120, content);
          transferred = gzipSync(archiveBytes);
        } else if (mode === 'altered late trailer') {
          const last = transferred.length - 1;
          transferred.writeUInt8(transferred.readUInt8(last) ^ 1, last);
        }
        const checksums = [
          `${sha256(bytes)}  ${root}-headers.tar.gz`,
          ...['win-arm64', 'win-x64', 'win-x86'].map(
            (arch) => `${sha256(nodeLib)}  ${arch}/node.lib`,
          ),
        ].join('\n');
        server.on('request', (request, response) => {
          if (request.url?.endsWith('.tar.gz')) {
            response.writeHead(200, { 'content-length': transferred.length });
            response.write(transferred.subarray(0, -8));
            setTimeout(() => response.end(transferred.subarray(-8)), 100);
          } else {
            response.end(request.url?.endsWith('.lib') ? nodeLib : checksums);
          }
        });
        await new Promise<void>((resolve, reject) => {
          server.once('error', reject);
          server.listen(0, '127.0.0.1', resolve);
        });
        const address = server.address();
        if (!address || typeof address === 'string') throw new Error('Missing local fixture port');
        const installation = promisify(execFile)(process.execPath, [
          require.resolve('node-gyp/bin/node-gyp.js'),
          'install',
          `--target=${version}`,
          `--devdir=${join(directory, 'installed')}`,
          `--dist-url=http://127.0.0.1:${address.port}`,
        ]);
        if (mode === 'valid') {
          await installation;
          expect(
            readFileSync(
              join(directory, 'installed', version, 'include', 'node', 'node.h'),
              'utf8',
            ),
          ).toBe(header);
        } else {
          await expect(installation).rejects.toThrow(/checksum|incorrect (?:data|length) check/);
        }
      } finally {
        await new Promise<void>((resolve, reject) => {
          if (!server.listening) return resolve();
          server.close((error) => (error ? reject(error) : resolve()));
        });
        rmSync(directory, { recursive: true, force: true });
      }
    },
    20000,
  );
});
