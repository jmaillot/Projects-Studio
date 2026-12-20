/* NV7 (run-2 audit server.js/me.views sibling UI finding:
   taskRow-unscoped-attr-interpolation + project-share-modal selector
   clobbering): stored task keys/ids and grouping keys are escaped in every
   taskRow/data-* interpolation, and A.shareInvite reads the share form from
   the #layer modal root instead of document-wide querySelector lookups.
   Static source pins follow the house extraction pattern (client modules
   pull the live app store and cannot be imported bare). */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { test } from 'node:test';

const ROOT = new URL('..', import.meta.url);
const taskList = fs.readFileSync(new URL('src/components/task-list.js', ROOT), 'utf8');
const actions = fs.readFileSync(new URL('src/actions/actions.js', ROOT), 'utf8');

test('NV7: task-list escapes t.id, t.key, opt.group and opt.key in taskRow', () => {
  const start = taskList.indexOf('export function taskRow(');
  assert.ok(start !== -1, 'taskRow exists');
  const body = taskList.slice(start, taskList.indexOf('export function listHtml(', start));
  assert.ok(body.includes('data-task-row="${esc(t.id)}"'), 'data-task-row escaped');
  assert.ok(body.includes('data-group="${esc(opt.group || \'\')}"'), 'data-group escaped');
  assert.ok(body.includes('data-lkey="${esc(opt.key || \'\')}"'), 'data-lkey escaped');
  assert.ok(body.includes('<span class="key">${esc(t.key)}</span>'), 'stored task key escaped');
  assert.ok(!/\$\{t\.id\}/.test(body), 'no raw t.id interpolation remains in taskRow');
  assert.ok(!/\$\{t\.key\}/.test(body), 'no raw t.key interpolation remains in taskRow');
  assert.ok(!/\$\{opt\.group/.test(body) || body.includes("esc(opt.group || '')"), 'opt.group only through esc');
});

test('NV7: A.shareInvite scopes its form reads to the #layer modal root', () => {
  const start = actions.indexOf('A.shareInvite = () => {');
  assert.ok(start !== -1, 'shareInvite handler exists');
  const body = actions.slice(start, actions.indexOf('\n};', start) + 3);
  assert.ok(body.includes("const shareRoot = $('#layer');"), 'reads the modal layer root');
  assert.ok(body.includes("shareRoot?.querySelector('#share-in')"), 'input read scoped to layer');
  assert.ok(body.includes("shareRoot?.querySelector('#share-perm')"), 'select read scoped to layer');
  assert.ok(!body.includes("$('#share-in')") && !body.includes("$('#share-perm')"), 'no document-wide share-form selector remains');
});
