/* FIXTURE ONLY — never imported by product code, never imported by any test
   that asserts behaviour. This is the pre-166 passTokenOk shape, kept verbatim
   so test/pass-token.test.mjs can prove its MN-02 regression is
   discriminating: the structural predicate must REJECT this source (plain
   string equality — leaks token prefix information via response-time deltas)
   while ACCEPTING the real pass-token.mjs. If this fixture ever passed the
   predicate, the regression would not discriminate against the old
   implementation. Do not "fix" it to use hashing — it is the bug, preserved. */
export function passTokenOk(headerValue, envValue) {
  return headerValue === envValue;
}
