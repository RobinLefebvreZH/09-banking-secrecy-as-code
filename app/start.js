// Starts the local interface:  npm run ui
//
// Without Sepolia settings in .env, the pilot runs locally and nothing is anchored. With
// SEPOLIA_RPC_URL and ANCHOR_ACCOUNT, and HashAnchor deployed (README), it asks once for that
// keystore's password, without echoing it, and anchors every record hash and log head.
// Serves the interface on http://127.0.0.1:<UI_PORT>.

import { mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Cast } from './cast.js';
import { Store, defaultStateDir } from './store.js';
import { DisclosureService } from './service.js';
import { createApp } from './server.js';
import { loadDeployment } from './deployment.js';

const [major, minor] = process.versions.node.split('.').map(Number);
if (major < 24 || (major === 24 && minor < 7)) {
  console.error(`Node.js 24.7 or later is required for ML-KEM (you have ${process.version}). With nvm: nvm install 24`);
  process.exit(1);
}

const CUSTODIANS = [
  { id: 'c1', name: 'Law firm (synthetic)' },
  { id: 'c2', name: 'Audit firm (synthetic)' },
  { id: 'c3', name: 'Notary (synthetic)' },
  { id: 'c4', name: 'Trust company (synthetic)' },
  { id: 'c5', name: 'Second law firm (synthetic)' },
];

function askHidden(question) {
  return new Promise((resolve, reject) => {
    const { stdin, stdout } = process;
    if (!stdin.isTTY) return reject(new Error('Run this in a terminal: passwords are typed, never passed as arguments.'));
    stdin.setRawMode(true);
    stdout.write(question);
    stdin.resume();
    let value = '';
    const onData = (buf) => {
      for (const ch of buf.toString('utf8')) {
        if (ch === '\r' || ch === '\n') {
          stdin.setRawMode(false); stdin.pause(); stdin.off('data', onData); stdout.write('\n');
          return resolve(value);
        }
        if (ch === '\u0003') { stdout.write('\n'); process.exit(130); }
        if (ch === '\u007f') value = value.slice(0, -1);
        else value += ch;
      }
    };
    stdin.on('data', onData);
  });
}

let anchor = null;
const rpcUrl = process.env.SEPOLIA_RPC_URL;
const account = process.env.ANCHOR_ACCOUNT;
const d = loadDeployment();
if (rpcUrl && account && d?.contracts?.hashAnchor) {
  const secretDir = mkdtempSync(join(tmpdir(), 'bsac-'));
  process.on('exit', () => rmSync(secretDir, { recursive: true, force: true }));
  for (const sig of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(sig, () => process.exit(0));
  const file = join(secretDir, 'anchor');
  writeFileSync(file, await askHidden(`Keystore password for ${account}: `), { mode: 0o600 });
  const cast = new Cast({ rpcUrl, passwordFiles: { [account]: file } });
  const me = await cast.address(account).catch(() => { throw new Error(`Wrong password for ${account}, or no such keystore (cast wallet list).`); });
  const owner = (await cast.call(d.contracts.hashAnchor, 'OWNER()(address)')).trim();
  if (owner.toLowerCase() !== me.toLowerCase()) throw new Error(`${account} (${me}) is not the owner of HashAnchor ${d.contracts.hashAnchor}.`);
  anchor = { cast, account, address: d.contracts.hashAnchor };
} else {
  console.log('Sepolia anchoring is off (see README). Running locally.');
}

const stateDir = defaultStateDir();
const store = new Store(stateDir);
if (process.platform === 'darwin') { try { execFileSync('tmutil', ['addexclusion', stateDir], { stdio: 'ignore' }); } catch { /* not fatal */ } }

const service = new DisclosureService({ store, custodians: CUSTODIANS, threshold: 3, anchor });
const app = createApp({ service });
const port = await app.listen(Number(process.env.UI_PORT || 8791));
console.log(`\nBanking Secrecy as Code pilot running on http://127.0.0.1:${port}`);
console.log(anchor ? `Hashes anchored on Sepolia in HashAnchor ${anchor.address}` : 'No anchoring.');
console.log('Synthetic data only. Press Ctrl+C to stop.\n');
