// End-to-end proof: user's Solution.hs + hidden Spec.hs -> parsed PASS/FAIL results.
const { runMhs, DONE } = require('./mhs-node');

const SOLUTION = `module Solution where

reverseString :: String -> String
reverseString = foldl (flip (:)) []

isLeap :: Int -> Bool
isLeap y = y \`rem\` 4 == 0 && (y \`rem\` 100 /= 0 || y \`rem\` 400 == 0)
`;

const SPEC = `module Spec(main) where
import Solution

check :: (Eq a, Show a) => String -> a -> a -> String
check n got want =
  if got == want then "PASS\\t" ++ n
  else "FAIL\\t" ++ n ++ "\\texpected " ++ show want ++ " but got " ++ show got

main :: IO ()
main = do
  mapM_ putStrLn
    [ check "reverses a word"         (reverseString "robot")   "tobor"
    , check "reverses empty string"   (reverseString "")        ""
    , check "1996 is a leap year"     (isLeap 1996)             True
    , check "1900 is not a leap year" (isLeap 1900)             False
    , check "2000 is a leap year"     (isLeap 2000)             True
    , check "deliberate failure"      (reverseString "abc")     "xyz"
    ]
  putStrLn "${DONE}"
`;

(async () => {
  const r = await runMhs({
    files: { 'Solution.hs': SOLUTION, 'Spec.hs': SPEC },
    args: ['-r', '-i/work', 'Spec'],
  });

  console.log(`status=${r.status}  ${r.ms} ms`);
  console.log('--- raw output ---');
  for (const l of r.lines) console.log(`  [${l.s}] ${l.t}`);

  const results = r.lines
    .filter(l => l.s === 'out' && /^(PASS|FAIL)\t/.test(l.t))
    .map(l => { const [k, name, msg] = l.t.split('\t'); return { ok: k === 'PASS', name, msg }; });

  console.log('--- parsed ---');
  for (const t of results) console.log(`  ${t.ok ? '✅' : '❌'} ${t.name}${t.msg ? ' — ' + t.msg : ''}`);
  console.log(`\n=== ${results.filter(t => t.ok).length} passed, ${results.filter(t => !t.ok).length} failed ===`);
  process.exit(0);
})();
