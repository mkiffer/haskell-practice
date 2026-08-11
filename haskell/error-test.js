// What does the learner see when their code doesn't compile, or blows up at runtime?
const { runMhs, DONE } = require('./mhs-node');

const SPEC = `module Spec(main) where
import Solution
main :: IO ()
main = do
  putStrLn (if isLeap 1996 then "PASS\\tleap" else "FAIL\\tleap")
  putStrLn "${DONE}"
`;

const cases = {
  'type error': 'module Solution where\n\nisLeap :: Int -> Bool\nisLeap y = y + 1\n',
  'syntax error': 'module Solution where\n\nisLeap :: Int -> Bool\nisLeap y = = y\n',
  'not implemented (error call)': 'module Solution where\n\nisLeap :: Int -> Bool\nisLeap y = error "implement me"\n',
  'missing function': 'module Solution where\n\nsomethingElse :: Int\nsomethingElse = 1\n',
};

(async () => {
  for (const [label, solution] of Object.entries(cases)) {
    const r = await runMhs({
      files: { 'Solution.hs': solution, 'Spec.hs': SPEC },
      args: ['-r', '-i/work', 'Spec'], timeoutMs: 60000,
    });
    const msgs = r.lines
      .map(l => `${l.s}: ${l.t}`)
      .filter(t => !/cannot find config file/.test(t) && t.trim() !== 'out: ');
    console.log(`\n### ${label}  (status=${r.status}, ${r.ms}ms)`);
    console.log(msgs.slice(0, 6).map(m => '    ' + m).join('\n') || '    (no output)');
  }
  process.exit(0);
})();
