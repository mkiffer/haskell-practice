// Measures the metric that actually matters: how long from "tap Run" to "see results".
const { runMhs, DONE } = require('./mhs-node');

const HARNESS = `
check :: (Eq a, Show a) => String -> a -> a -> String
check n got want =
  if got == want then "PASS\\t" ++ n
  else "FAIL\\t" ++ n ++ "\\texpected " ++ show want ++ " but got " ++ show got
`;

const cases = {
  trivial: {
    'Solution.hs': 'module Solution where\nanswer :: Int\nanswer = 42\n',
    'Spec.hs': `module Spec(main) where\nimport Solution\n${HARNESS}
main :: IO ()
main = do
  mapM_ putStrLn [ check "answer" answer 42 ]
  putStrLn "${DONE}"
`,
  },
  typical: {
    'Solution.hs': `module Solution where
import Data.Char (toLower, isAlpha)
import Data.List (sort, group, nub)

isPangram :: String -> Bool
isPangram s = length (nub [toLower c | c <- s, isAlpha c]) == 26

anagramsFor :: String -> [String] -> [String]
anagramsFor w = filter (\\c -> norm c /= norm w && sort (lower c) == sort (lower w))
  where norm = lower
        lower = map toLower

rle :: String -> [(Char, Int)]
rle = map (\\g -> (head g, length g)) . group
`,
    'Spec.hs': `module Spec(main) where\nimport Solution\n${HARNESS}
main :: IO ()
main = do
  mapM_ putStrLn
    [ check "pangram yes" (isPangram "the quick brown fox jumps over the lazy dog") True
    , check "pangram no"  (isPangram "hello world") False
    , check "anagrams"    (anagramsFor "listen" ["enlists","google","inlets","banana"]) ["inlets"]
    , check "rle"         (rle "aaabbc") [('a',3),('b',2),('c',1)]
    ]
  putStrLn "${DONE}"
`,
  },
  lazy: {
    'Solution.hs': `module Solution where

primes :: [Int]
primes = sieve [2..] where sieve (p:xs) = p : sieve [x | x <- xs, x \`rem\` p /= 0]

collatz :: Int -> Int
collatz 1 = 0
collatz n = 1 + collatz (if even n then n \`div\` 2 else 3*n+1)

pascal :: Int -> [[Int]]
pascal n = take n (iterate (\\r -> zipWith (+) (0:r) (r ++ [0])) [1])
`,
    'Spec.hs': `module Spec(main) where\nimport Solution\n${HARNESS}
main :: IO ()
main = do
  mapM_ putStrLn
    [ check "primes"  (take 10 primes) [2,3,5,7,11,13,17,19,23,29]
    , check "collatz" (collatz 27) 111
    , check "pascal"  (pascal 5 !! 4) [1,4,6,4,1]
    ]
  putStrLn "${DONE}"
`,
  },
};

(async () => {
  for (const [name, files] of Object.entries(cases)) {
    const r = await runMhs({ files, args: ['-r', '-i/work', 'Spec'], timeoutMs: 180000 });
    const tests = r.lines.filter(l => /^(PASS|FAIL)\t/.test(l.t));
    const failed = tests.filter(l => l.t.startsWith('FAIL'));
    console.log(`${name.padEnd(9)} status=${String(r.status).padEnd(8)} total=${String(r.ms).padStart(6)}ms  ${tests.length} tests, ${failed.length} failed`);
    for (const f of failed) console.log('           ', f.t.replace(/\t/g, ' '));
    for (const l of r.lines.filter(x => x.s === 'err')) console.log('    [err]', l.t);
  }
  process.exit(0);
})();
