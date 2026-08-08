// The teaching path: a concept spine over the problems in problems.js.
//
// Lessons are purely additive. problems.js stays the authoritative registry (verify-problems.js
// and references.js are both keyed by slug); a lesson only ever *references* a problem by slug,
// so a mistake here can never break the test harness.
//
// A lesson owns an ordered list of steps. Flattening every lesson's steps gives one linear
// spine, which is what the Continue button walks.
//
//   { kind: 'read',     blocks }                  prose only
//   { kind: 'example',  code, blocks }            a compile-verified snippet, display-only
//   { kind: 'exercise', slug, aside? }            a problem, optionally with a pattern note
//
// Prose is typed blocks rather than Markdown — no parser, no new asset to cache, and the
// renderer escapes everything:
//
//   { p:   '...' }   a paragraph
//   { code: '...' }  an inline fragment: a type signature or an expression sketch. NOT compiled,
//                    because these are usually not standalone-valid. Keep them trivial.
//   { tip: '...' }   a callout, typically a MicroHs gotcha
//
// `example.code` is a module *body* (imports and declarations, no `module` header and no
// `main`). verify-lessons.js wraps it and compiles it under the real MicroHs wasm, so anything
// in an example step is proven to work on-device. Anything you want proven goes in an example,
// not in a { code } block.
//
// Run `node verify-lessons.js` after editing, and `node check-assets.js` if you add a file.

const LESSONS = [
  {
    id: 'shape',
    title: 'The shape of a function',
    blurb: 'Type signatures, pattern matching, guards, where.',
    steps: [
      { kind: 'read', blocks: [
        { p: 'A Haskell function is usually written twice: once as a type, once as equations. The type comes first and does more work than you expect — it is the thing you design, and the equations follow from it.' },
        { code: 'twoFer :: Maybe String -> String' },
        { p: 'That signature says the input may or may not be there, and the output always is. Before writing any code you already know there are two cases to handle, and the compiler will tell you if you forget one.' },
        { p: 'You handle those cases by writing one equation per shape of the input. This is pattern matching, and it replaces most of the branching you would write in another language.' },
      ]},
      { kind: 'example', code: `greet :: Maybe String -> String
greet Nothing     = "Hello, stranger."
greet (Just name) = "Hello, " ++ name ++ "."
`, blocks: [
        { p: 'Two equations, one per constructor of Maybe. No if, no null check. The argument is taken apart in the position where it is named.' },
      ]},
      { kind: 'read', blocks: [
        { p: 'Pattern matching splits on the *shape* of a value. When you need to split on a condition instead, use guards — a stack of boolean tests read top to bottom, with otherwise as the catch-all.' },
      ]},
      { kind: 'example', code: `classify :: Int -> String
classify n
  | n < 0     = "negative"
  | n == 0    = "zero"
  | n < 10    = "small"
  | otherwise = "large"
`, blocks: [
        { p: 'Guards belong to a single equation, so all four branches share the argument n. Order matters: the first guard that holds wins.' },
      ]},
      { kind: 'read', blocks: [
        { p: 'The third piece is where, which names a sub-expression without lifting it to the top level. It is scoped to the equation above it and can see that equation\'s arguments, which makes it the natural home for the messy part of a definition.' },
      ]},
      { kind: 'example', code: `describeYear :: Int -> String
describeYear y
  | leap      = show y ++ " is a leap year"
  | otherwise = show y ++ " is not a leap year"
  where
    leap = y \`rem\` 4 == 0 && (y \`rem\` 100 /= 0 || y \`rem\` 400 == 0)
`, blocks: [
        { p: 'leap is visible to both guards and to the right-hand sides, and invisible outside describeYear. Note the backticks: they turn the two-argument function rem into an infix operator.' },
        { tip: 'MicroHs has rem and quot. Prefer them over mod and div unless you specifically want the behaviour on negative numbers to differ.' },
      ]},
      { kind: 'exercise', slug: 'two-fer' },
      { kind: 'exercise', slug: 'leap' },
      { kind: 'exercise', slug: 'raindrops' },
    ],
  },

  {
    id: 'recursion',
    title: 'Recursion over lists',
    blurb: 'Base case, cons case, and carrying state in an argument.',
    steps: [
      { kind: 'read', blocks: [
        { p: 'A Haskell list has exactly two shapes: the empty list, and one element in front of another list. Every list function you write is a pattern match on those two cases.' },
        { code: 'f []     = ...\nf (x:xs) = ...' },
        { p: 'The empty case is the answer when there is nothing left. The cons case combines the first element with the answer for the rest. Write the empty case first and the cons case tends to fall out.' },
      ]},
      { kind: 'example', code: `count :: Char -> String -> Int
count _ []     = 0
count c (x:xs) = (if x == c then 1 else 0) + count c xs
`, blocks: [
        { p: 'The underscore is a pattern that matches anything and binds nothing — in the empty case the character is irrelevant, and saying so is clearer than naming a variable you never use.' },
      ]},
      { kind: 'read', blocks: [
        { p: 'That version builds its answer on the way back out of the recursion. The other style carries the answer forward in an extra argument, which is how you write anything that behaves like a running total or a stack.' },
      ]},
      { kind: 'example', code: `depth :: String -> Int -> Int
depth []     d = d
depth (c:cs) d
  | c == '('  = depth cs (d + 1)
  | c == ')'  = depth cs (d - 1)
  | otherwise = depth cs d
`, blocks: [
        { p: 'd is the state. Each step consumes one character and passes an updated d along; when the input runs out, the state is the answer. A bracket checker is this plus a list instead of a number.' },
      ]},
      { kind: 'read', blocks: [
        { p: 'Before writing a recursive function, check whether the standard library already wrote it. Walking two lists in step is common enough to have a name.' },
      ]},
      { kind: 'example', code: `differences :: String -> String -> [Bool]
differences = zipWith (/=)
`, blocks: [
        { p: 'zipWith applies a two-argument function to matching positions and stops at the shorter list. Counting the Trues in that result is most of a Hamming distance.' },
        { tip: 'Because zipWith stops at the shorter list, it will not notice that the inputs were different lengths. If that is an error, check the lengths yourself first.' },
      ]},
      { kind: 'exercise', slug: 'hamming' },
      { kind: 'exercise', slug: 'matching-brackets', aside: [
        { p: 'Pattern: an explicit stack. Push on an opener, pop and compare on a closer, and the input is balanced only if the stack ends empty. In Haskell the stack is just a list carried as an argument, exactly like d above.' },
      ]},
    ],
  },

  {
    id: 'map-filter',
    title: 'map, filter, comprehensions',
    blurb: 'Transform and select without writing the recursion.',
    steps: [
      { kind: 'read', blocks: [
        { p: 'Most list recursion you would write by hand is one of two shapes: change every element, or keep some of them. Those have names, and using them says what you meant rather than how the loop went.' },
      ]},
      { kind: 'example', code: `import Data.Char (toUpper)

shout :: String -> String
shout = map toUpper
`, blocks: [
        { p: 'Note there is no argument on the left. shout is defined as *being* the function map toUpper rather than as what it does to a string. This is point-free style, and it reads well when the definition really is just a pipeline.' },
      ]},
      { kind: 'read', blocks: [
        { p: 'filter keeps the elements satisfying a predicate. When you want to transform and select at once, a list comprehension does both, and is often the more readable of the two.' },
      ]},
      { kind: 'example', code: `evensA :: [Int] -> [Int]
evensA = filter even

evensB :: [Int] -> [Int]
evensB xs = [x | x <- xs, even x]
`, blocks: [
        { p: 'The same function twice. Read the comprehension as: collect x, where x is drawn from xs, keeping those where even x holds.' },
      ]},
      { kind: 'example', code: `import Data.Char (isAlpha, toLower)

letters :: String -> String
letters s = [toLower c | c <- s, isAlpha c]
`, blocks: [
        { p: 'Here the comprehension earns its place: filtering to alphabetic characters and lowercasing them in one pass. Written with map and filter it would be map toLower (filter isAlpha s) — fine, but you have to read it right to left.' },
        { tip: 'A comprehension can also draw from a range: [n | n <- [1 .. limit - 1], n `rem` 3 == 0]. That pattern solves more of these problems than you would guess.' },
      ]},
      { kind: 'exercise', slug: 'pangram' },
      { kind: 'exercise', slug: 'acronym' },
      { kind: 'exercise', slug: 'difference-of-squares' },
    ],
  },

  {
    id: 'folds',
    title: 'Folds',
    blurb: 'Collapsing a list to a single value — the one abstraction to internalise.',
    steps: [
      { kind: 'read', blocks: [
        { p: 'map and filter give you a list back. When you want *one* value out of a list — a sum, a maximum, a string, a count — that is a fold, and it is the most useful function in the language to have properly in your hands.' },
        { code: 'foldr :: (a -> b -> b) -> b -> [a] -> b' },
        { p: 'Read the three arguments as: how to combine one element with the answer for the rest, the answer for the empty list, and the list. Those are exactly the two equations you were writing by hand in the last lesson, handed over as arguments.' },
      ]},
      { kind: 'example', code: `mySum :: [Int] -> Int
mySum = foldr (+) 0
`, blocks: [
        { p: 'Combine with (+), start from 0. sum, product, length, and, or, concat and maximum are all this function with different arguments.' },
      ]},
      { kind: 'read', blocks: [
        { p: 'foldr associates to the right, building its result from the end of the list backwards. foldl goes the other way, carrying an accumulator forward — the same shape as the depth function two lessons back. When the combining operation is not symmetric, the difference is visible, and you can exploit it.' },
      ]},
      { kind: 'example', code: `myReverse :: [a] -> [a]
myReverse = foldl (flip (:)) []
`, blocks: [
        { p: 'Worth sitting with. (:) puts an element on the front of a list; flip swaps its arguments so it takes the list first. Fold that over a list from the left and each element lands in front of everything seen so far, which is a reversal. Nine characters, no recursion.' },
      ]},
      { kind: 'example', code: `longest :: [String] -> String
longest = foldr pick ""
  where pick s best = if length s > length best then s else best
`, blocks: [
        { p: 'The accumulator does not have to be a number. Here it is the best candidate so far, which makes this a search written as a fold.' },
        { tip: 'If you find yourself writing an explicit recursion whose only job is to accumulate, stop and ask which fold it is. It almost always is one.' },
      ]},
      { kind: 'exercise', slug: 'reverse-string' },
      { kind: 'exercise', slug: 'scrabble-score' },
      { kind: 'exercise', slug: 'sum-of-multiples' },
    ],
  },

  {
    id: 'maybe',
    title: 'Maybe and total functions',
    blurb: 'Making "this can fail" part of the type.',
    steps: [
      { kind: 'read', blocks: [
        { p: 'A total function returns a sensible answer for every input its type allows. Where another language would throw, or return null, or return -1 and hope you check, Haskell changes the return type to say so.' },
      ]},
      { kind: 'example', code: `safeDiv :: Int -> Int -> Maybe Int
safeDiv _ 0 = Nothing
safeDiv a b = Just (a \`quot\` b)
`, blocks: [
        { p: 'The type now tells the truth about the function, and callers cannot use the result without deciding what to do about Nothing. That is the whole point: the failure case stops being something you might forget.' },
      ]},
      { kind: 'read', blocks: [
        { p: 'The cost lands when you combine two of them, because you have to unwrap both. Written out longhand it is a nest of cases.' },
      ]},
      { kind: 'example', code: `addMaybes :: Maybe Int -> Maybe Int -> Maybe Int
addMaybes ma mb =
  case ma of
    Nothing -> Nothing
    Just a  -> case mb of
                 Nothing -> Nothing
                 Just b  -> Just (a + b)
`, blocks: [
        { p: 'Verbose, but nothing is hidden — and this is the shape you will write when transcribing a list element by element, where any single failure has to sink the whole result.' },
      ]},
      { kind: 'read', blocks: [
        { p: 'Often you can avoid the nesting entirely by checking the precondition once, up front, and only then doing the work. When it applies this is much the clearer option.' },
      ]},
      { kind: 'example', code: `allDigits :: String -> Maybe String
allDigits s
  | all (\`elem\` "0123456789") s = Just s
  | otherwise                   = Nothing
`, blocks: [
        { p: 'One guard, one traversal, no nesting. The backticked section (`elem` "0123456789") is a function waiting for its first argument — a character — which is exactly what all wants to be handed.' },
        { tip: 'MicroHs has Data.Maybe, but you will rarely need it here. case and guards cover almost everything these problems ask for.' },
      ]},
      { kind: 'exercise', slug: 'rna-transcription' },
      { kind: 'exercise', slug: 'collatz-conjecture' },
      { kind: 'exercise', slug: 'nucleotide-count' },
      { kind: 'exercise', slug: 'binary-search', aside: [
        { p: 'Pattern: halve the search space. Maybe is the right return type because the value may be absent, and the recursion carries the surviving bounds as arguments — the accumulator idea again, with two numbers instead of one.' },
      ]},
    ],
  },

  {
    id: 'data-list',
    title: 'The Data.List toolkit',
    blurb: 'sort, group, nub, lookup — and why there is no Data.Map here.',
    steps: [
      { kind: 'read', blocks: [
        { p: 'This app runs on MicroHs, a Haskell subset, and it has no Data.Map and no Data.Set. That sounds like a hardship and mostly is not: for the sizes these problems deal in, a sorted list or a list of pairs is fine, and the code is often shorter.' },
        { p: 'The move to learn is reducing a value to a canonical form — a form where two things that should count as equal become literally equal — and then just using ==.' },
      ]},
      { kind: 'example', code: `import Data.List (sort)

sameLetters :: String -> String -> Bool
sameLetters a b = sort a == sort b
`, blocks: [
        { p: 'Two words are anagrams exactly when their sorted letters match. Sorting throws away the ordering, which is precisely the information that should not matter.' },
      ]},
      { kind: 'read', blocks: [
        { p: 'group collects adjacent equal elements into sublists. On its own that gives you runs; after a sort it gives you a frequency table, which is the job you would otherwise reach for a Map to do.' },
      ]},
      { kind: 'example', code: `import Data.List (sort, group)

runs :: String -> [(Char, Int)]
runs s = map (\\g -> (head g, length g)) (group s)

frequencies :: String -> [(Char, Int)]
frequencies s = runs (sort s)
`, blocks: [
        { p: 'One function, two uses, and the only difference is whether you sort first. Without the sort you get runs of adjacent characters — run-length encoding. With it you get counts across the whole string.' },
      ]},
      { kind: 'example', code: `scoreOf :: Char -> Int
scoreOf c =
  case lookup c table of
    Just n  -> n
    Nothing -> 0
  where table = [('a', 1), ('b', 3), ('c', 3), ('q', 10)]
`, blocks: [
        { p: 'A list of pairs plus lookup is a dictionary. lookup returns Maybe, so the missing case is handled rather than assumed — the previous lesson, showing up in ordinary code.' },
        { tip: 'nub removes duplicates and is quadratic. On these inputs that is irrelevant; on a large list it would not be, and the fix is sort first and then discard adjacent equals.' },
      ]},
      { kind: 'exercise', slug: 'isogram' },
      { kind: 'exercise', slug: 'anagram', aside: [
        { p: 'Pattern: canonical form. Lowercase and sort both sides, compare those. Watch the edge case in the tests — a word is not considered an anagram of itself, so equality of the originals has to be excluded separately.' },
      ]},
      { kind: 'exercise', slug: 'run-length-encoding' },
    ],
  },

  {
    id: 'laziness',
    title: 'Laziness and infinite lists',
    blurb: 'Describing a whole sequence, then taking only what you need.',
    steps: [
      { kind: 'read', blocks: [
        { p: 'Haskell does not evaluate anything until the answer is demanded. The practical consequence is that a list does not have to be finite: you can define all of something and let the consumer decide how much of it to look at.' },
      ]},
      { kind: 'example', code: `naturals :: [Int]
naturals = [1 ..]

firstFive :: [Int]
firstFive = take 5 naturals
`, blocks: [
        { p: '[1 ..] is every positive integer. Nothing hangs, because nothing has been asked for yet — take 5 demands exactly five elements and the rest is never built.' },
      ]},
      { kind: 'read', blocks: [
        { p: 'iterate is the workhorse: hand it a step function and a starting point, and it gives you the infinite list of repeated applications. Anything defined by "and then do that again" fits.' },
      ]},
      { kind: 'example', code: `powers :: [Int]
powers = iterate (* 2) 1

smallSquares :: [Int]
smallSquares = takeWhile (< 100) (map (\\n -> n * n) [1 ..])
`, blocks: [
        { p: 'powers is 1, 2, 4, 8, … indefinitely. smallSquares maps over an infinite list and stops when takeWhile sees its first failure. Rows of a triangle, where each row is built from the one above, are the same idea.' },
      ]},
      { kind: 'read', blocks: [
        { p: 'The one thing that will genuinely hang your iPad is asking for a fixed number of results from a filter over an infinite list, when there are not that many left to find.' },
        { code: 'take 5 (filter even primes)' },
        { p: 'take 5 waits for a fifth even prime. There is exactly one, so the search runs forever with no output. takeWhile over a bounded prefix stops on its own and is almost always what you actually meant.' },
      ]},
      { kind: 'example', code: `belowFifty :: [Int] -> [Int]
belowFifty xs = takeWhile (< 50) xs
`, blocks: [
        { tip: 'This is not hypothetical — it is the bug that verify-problems.js was written to catch, found in an early version of the sieve tests. If a run never finishes, suspect this shape first.' },
      ]},
      { kind: 'exercise', slug: 'sieve' },
      { kind: 'exercise', slug: 'pascals-triangle' },
      { kind: 'exercise', slug: 'prime-factors' },
    ],
  },

  {
    id: 'chars-numbers',
    title: 'Characters, numbers and bits',
    blurb: 'Crossing between Char, Int and the bits underneath.',
    steps: [
      { kind: 'read', blocks: [
        { p: 'Several of these problems come down to moving between representations: a character and its code point, a number and its digits, an integer and the flags packed into it. Data.Char and Data.Bits cover all three, and MicroHs has both.' },
        { p: 'ord turns a Char into its Int code point and chr turns it back. Arithmetic relative to a base character is how you do anything alphabet-shaped.' },
      ]},
      { kind: 'example', code: `import Data.Char (ord, chr, isAlpha)

shift :: Int -> Char -> Char
shift n c
  | isAlpha c = chr (ord 'a' + (ord c - ord 'a' + n) \`rem\` 26)
  | otherwise = c
`, blocks: [
        { p: 'ord c - ord \'a\' is the letter\'s position in the alphabet, 0 for a. Do the arithmetic there, wrap with rem 26, then add the base back and convert. Mirroring the alphabet instead of rotating it is the same manoeuvre with a subtraction.' },
      ]},
      { kind: 'read', blocks: [
        { p: 'For digits, the shortest honest route is via the decimal representation: show the number, then convert each character.' },
      ]},
      { kind: 'example', code: `import Data.Char (digitToInt)

digitsOf :: Int -> [Int]
digitsOf n = map digitToInt (show n)
`, blocks: [
        { p: 'Once you have [Int], length gives the digit count and a fold gives the total — everything an Armstrong number needs.' },
        { tip: 'This only behaves for non-negative numbers; show (-12) starts with a minus sign that digitToInt will reject. Guard the negative case rather than debugging it later.' },
      ]},
      { kind: 'read', blocks: [
        { p: 'When an integer is being used as a set of flags, testBit asks whether a given bit is set, and a comprehension over the bit positions turns the whole thing into a list.' },
      ]},
      { kind: 'example', code: `import Data.Bits (testBit)

setFlags :: Int -> [Int]
setFlags score = [i | i <- [0 .. 7], testBit score i]
`, blocks: [
        { p: 'Bounding the range at 7 is what makes unknown high bits get ignored rather than crashing — worth noticing, because the tests check exactly that.' },
      ]},
      { kind: 'exercise', slug: 'armstrong-numbers' },
      { kind: 'exercise', slug: 'atbash-cipher' },
      { kind: 'exercise', slug: 'allergies' },
    ],
  },

  {
    id: 'mixed',
    title: 'Mixed practice',
    blurb: 'Two problems that are about the approach rather than a new piece of Haskell.',
    steps: [
      { kind: 'read', blocks: [
        { p: 'These last two do not teach you anything new about the language. Everything they need — guards, folds, comprehensions, assoc lists — you have already seen. What they ask for is picking the right shape of solution, which is the part that stays hard after the syntax stops being.' },
        { p: 'Each comes with a note on the pattern it wants. Read it, then look away and try to reconstruct why that shape fits before you start typing.' },
      ]},
      { kind: 'exercise', slug: 'luhn', aside: [
        { p: 'Pattern: process digits from the right. The doubling rule is positional and counts from the end, so reverse first and then the rule becomes "every odd index", which zipWith over [0 ..] can express directly.' },
        { p: 'Do the validation before the arithmetic: strip spaces, reject anything under two characters, reject any non-digit. Getting those out of the way first leaves a clean list of digits to fold.' },
      ]},
      { kind: 'exercise', slug: 'roman-numerals', aside: [
        { p: 'Pattern: greedy subtraction against a lookup table. Put the values in descending order and include the subtractive pairs — 900 as CM, 400 as CD, 90 as XC — as entries in their own right rather than special cases in the code.' },
        { p: 'Then the algorithm is: take the largest entry that fits, emit its letters, subtract, repeat. The table does the thinking, which is the point of the pattern.' },
      ]},
    ],
  },
];

/**
 * The linear spine: every step of every lesson, in order.
 * Returns [{ lessonId, lessonTitle, stepIndex, step, key }], where `key` identifies a step
 * for storage (cursor position, prose collapse state).
 */
function flattenSpine() {
  const spine = [];
  for (const lesson of LESSONS) {
    lesson.steps.forEach((step, stepIndex) => {
      spine.push({
        lessonId: lesson.id,
        lessonTitle: lesson.title,
        stepIndex,
        step,
        key: lesson.id + ':' + stepIndex,
      });
    });
  }
  return spine;
}
