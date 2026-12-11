/* Node module hooks for the 172-08 Task 3 executable hydrate pin.

   The 172-07 WR-01 go() pin (test/helpers/timer-go-loader.mjs) stubs
   /components/timer-bar.js — among render.js's whole import inventory — with
   the stub keyed on the RESOLVED PATH for ANY parent. A direct,
   parent-is-the-test-file import of the REAL timer-bar.js would therefore be
   swallowed by that stub (the hook chain is LIFO, so this loader must be
   registered LAST to run FIRST — see the test file's registration comment).

   This hook short-circuits ONLY the hydrate pin's graph to the real modules:
   the test file's own import of ../src/components/timer-bar.js, plus every
   import made FROM a module this loader served real (a cascade Set — the
   real bar needs real store/i18n/utils/icons, while the render.js stub
   inventory stays exactly as in 172-07, WR-01 recorder untouched). Bare
   specifiers (virtual:icons) fall through to the registered chain, where
   virtual-icons-loader resolves them. */

const REAL_ROOT = new URL('../../src/', import.meta.url);

/* URLs this loader has served as REAL modules — their own imports cascade
   to real too, so the bar graph stays coherent instead of mixing real
   modules with go-loader stubs (real store.js needs the real utils.js
   exports, not the render-graph stub inventory). */
const realServed = new Set();

export async function resolve(specifier, context, nextResolve) {
  const parent = context.parentURL || '';
  const direct =
    parent.includes('time-timer-client.test.mjs') &&
    specifier.endsWith('timer-bar.js');
  if (!direct && !realServed.has(parent)) return nextResolve(specifier, context);
  let real;
  try {
    real = new URL(specifier, parent).href;
  } catch {
    return nextResolve(specifier, context);
  }
  if (!real.startsWith(REAL_ROOT.href)) return nextResolve(specifier, context);
  realServed.add(real);
  return { url: real, shortCircuit: true };
}
