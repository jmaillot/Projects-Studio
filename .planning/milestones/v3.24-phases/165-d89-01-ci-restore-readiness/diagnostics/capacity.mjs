/* capacity.mjs — Phase 165 D89 capacity sampler (pure adapter).
 *
 * Measures the environment dimensions the D89 diagnosis needs per slot
 * (SC1: temp storage, quota, scratch bytes/inodes and runner capacity are
 * MEASURED, never asserted). One `sample()` call returns ONE timestamped
 * object: wall, tmpdir (sha16-hashed), TMPDIR (present/absent plus sha16
 * when present), fsType (from /proc/mounts, longest-prefix match on the
 * tmpdir — tmpfs is NOT ext4, research Pitfall 5), bsize/bavail/bfree/
 * blocks, f_files/f_ffree, nproc, loadavg, and cgroup
 * {nr_throttled, throttled_usec} when /sys/fs/cgroup/cpu.stat is readable.
 *
 * This module NEVER spawns, never shells out, and never writes. Only
 * Node built-ins. Ids and paths leave this module as sha16 digests only.
 */
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import process from 'node:process';

const sha16 = v => crypto.createHash('sha256').update(String(v)).digest('hex').slice(0, 16);

/* Filesystem TYPE for the tmpdir via /proc/mounts, longest-prefix match.
 * Linux-only by design (the venues are local Linux and ubuntu-latest). */
function fsTypeForMount(target) {
  try {
    let best = null;
    let bestLen = -1;
    for (const line of fs.readFileSync('/proc/mounts', 'utf8').split('\n')) {
      const parts = line.split(' ');
      const mnt = parts[1];
      const type = parts[2];
      if (!mnt || !type) continue;
      const prefix = mnt === '/' ? '/' : `${mnt}/`;
      if ((target === mnt || target.startsWith(prefix)) && mnt.length > bestLen) {
        best = type;
        bestLen = mnt.length;
      }
    }
    return best;
  } catch {
    return null;
  }
}

function cgroupCpuStat() {
  try {
    const out = {};
    for (const line of fs.readFileSync('/sys/fs/cgroup/cpu.stat', 'utf8').split('\n')) {
      const m = line.match(/^(\w+)\s+(\d+)$/);
      if (m) out[m[1]] = Number(m[2]);
    }
    const row = {};
    if (out.nr_throttled !== undefined) row.nr_throttled = out.nr_throttled;
    if (out.throttled_usec !== undefined) row.throttled_usec = out.throttled_usec;
    return Object.keys(row).length ? row : null;
  } catch {
    return null;
  }
}

export function sample() {
  const tmpdir = os.tmpdir();
  const tmpdirEnv = 'TMPDIR' in process.env ? process.env.TMPDIR : null;
  const st = fs.statfsSync(tmpdir);
  const row = {
    wall: new Date().toISOString(),
    tmpdir: sha16(tmpdir),
    TMPDIR: tmpdirEnv === null ? 'absent' : { present: true, sha16: sha16(tmpdirEnv) },
    fsType: fsTypeForMount(tmpdir) ?? 'unknown',
    bsize: st.bsize,
    bavail: st.bavail,
    bfree: st.bfree,
    blocks: st.blocks,
    f_files: st.files,
    f_ffree: st.ffree,
    nproc: os.cpus().length,
    loadavg: os.loadavg(),
  };
  const cg = cgroupCpuStat();
  if (cg) row.cgroup = cg;
  return row;
}
