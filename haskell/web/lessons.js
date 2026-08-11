// The teaching path: a concept spine over the problems in problems.js.
//
// Lessons are purely additive. problems.js stays the authoritative registry (verify-problems.js
// and references.js are both keyed by slug); a lesson only ever *references* a problem by slug,
// so a mistake here can never break the test harness.
//
// A lesson owns an ordered list of steps. Flattening every lesson's steps gives one linear
// spine, which is what the Continue button walks. There are only two kinds:
//
//   { kind: 'read',     blocks }         prose, code and diagrams interleaved
//   { kind: 'exercise', slug, aside? }   a problem, optionally with a pattern note
//
// Prose is typed blocks rather than Markdown — no parser, no new asset to cache, and the
// renderer builds every block with textContent, so nothing here can inject markup:
//
//   { h:      '...' }  a subheading, breaking a long page into named sections. A short noun
//                      phrase in sentence case; never the last block in a step.
//   { p:      '...' }  a paragraph
//   { tip:    '...' }  a callout, typically a MicroHs gotcha
//   { code:   '...' }  an inline fragment: a type signature or an expression sketch. NOT
//                      compiled, because these are usually not standalone-valid. Keep trivial.
//   { sample: '...' }  a module *body* (imports and declarations, no `module` header and no
//                      `main`). verify-lessons.js wraps it and compiles it under the real
//                      MicroHs wasm, so a sample is proven to build on-device.
//   { figure: '...' }  a monospace diagram. Rendered `white-space: pre`, so it must not rely on
//                      wrapping; verify-lessons.js rejects lines wider than the pane.
//
// Because code is a block rather than a step, prose can introduce a snippet rather than only
// follow it — which is why a lesson is a few substantial steps and not a dozen fragments.
//
// Compiling is not the same as being correct: a sample can build and still teach the wrong
// thing. Reason through the edge cases by hand as well as running the verifier.
//
// Run `node verify-lessons.js` after editing, and `node check-assets.js` if you add a file.

const LESSONS = [
  {
    id: 'shape',
    title: 'The shape of a function',
    blurb: 'Type signatures, pattern matching, guards, where.',
    steps: [
      { kind: 'read', blocks: [
        { h: 'A type, then equations' },
        { p: 'A Haskell function is usually written twice: once as a type, once as equations. The type comes first and does more work than you expect — it is the thing you design, and the equations follow from it.' },
        { code: 'twoFer :: Maybe String -> String' },
        { p: 'That signature says the input may or may not be there, and the output always is. Before writing any code you already know there are two cases to handle, and the compiler will tell you if you forget one.' },
        { h: 'One equation per shape' },
        { p: 'You handle those cases by writing one equation per shape of the input. This is pattern matching, and it replaces most of the branching you would write in another language.' },
        { sample: `greet :: Maybe String -> String
greet Nothing     = "Hello, stranger."
greet (Just name) = "Hello, " ++ name ++ "."
` },
        { p: 'Two equations, one per constructor of Maybe. No if, no null check. The argument is taken apart in the position where it is named.' },
      ]},

      { kind: 'read', blocks: [
        { h: 'Splitting on a condition' },
        { p: 'Pattern matching splits on the *shape* of a value. When you need to split on a condition instead, use guards — a stack of boolean tests read top to bottom, with otherwise as the catch-all.' },
        { sample: `classify :: Int -> String
classify n
  | n < 0     = "negative"
  | n == 0    = "zero"
  | n < 10    = "small"
  | otherwise = "large"
` },
        { p: 'Guards belong to a single equation, so all four branches share the argument n. Order matters: the first guard that holds wins, which is why the n < 10 case does not have to say "and not negative".' },
        { h: 'Naming part of a definition' },
        { p: 'The third piece is where, which names a sub-expression without lifting it to the top level. It is scoped to the equation above it and can see that equation\'s arguments, which makes it the natural home for the messy part of a definition.' },
        { sample: `describeYear :: Int -> String
describeYear y
  | leap      = show y ++ " is a leap year"
  | otherwise = show y ++ " is not a leap year"
  where
    leap = y \`rem\` 4 == 0 && (y \`rem\` 100 /= 0 || y \`rem\` 400 == 0)
` },
        { p: 'leap is visible to both guards and to the right-hand sides, and invisible outside describeYear. Note the backticks: they turn the two-argument function rem into an infix operator, so it reads like the arithmetic it is.' },
        { tip: 'Worth knowing before the OCaml path: there is no where in OCaml at all, only a let ... in that must come before its use. Part of what makes where comfortable here is that its bindings are lazy — leap is never computed for an input that does not reach a guard needing it. A strict language cannot lift a binding out of a branch that way, so the same definition has to be arranged differently.' },

        { h: 'Two ways to divide' },
        { p: 'MicroHs gives you two ways to divide, and they are not interchangeable. quot and rem truncate toward zero; div and mod round down, toward minus infinity.' },
        { sample: `truncated :: Int
truncated = (-7) \`quot\` 2      -- -3

floored :: Int
floored = (-7) \`div\` 2         -- -4

remainder :: Int
remainder = (-7) \`rem\` 2       -- -1

modulus :: Int
modulus = (-7) \`mod\` 2         --  1
` },
        { tip: 'On non-negative numbers the two pairs agree exactly, and every problem in this path stays non-negative — so pick one and be consistent. The difference only bites when a value can go negative, which is worth remembering when you shift an alphabet backwards later on.' },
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
        { h: 'Two shapes, two equations' },
        { p: 'A Haskell list has exactly two shapes: the empty list, and one element in front of another list. Every list function you write is a pattern match on those two cases.' },
        { code: 'f []     = ...\nf (x:xs) = ...' },
        { h: 'Undoing one layer of cons' },
        { p: 'The square brackets are punctuation. Underneath, a list is built from (:) — pronounced "cons" — and the pattern (x:xs) simply undoes one layer of it.' },
        { figure: `[1,2,3]   is really   1 : (2 : (3 : []))

matching (x:xs) against it:

   x  = 1
   xs =     2 : (3 : [])   ==  [2,3]

...and one step later:

   x  = 2
   xs =          3 : []    ==  [3]

...then x = 3, xs = [], and the
next call matches the empty case.` },
        { h: 'Writing the two cases' },
        { p: 'The empty case is the answer when there is nothing left. The cons case combines the first element with the answer for the rest. Write the empty case first and the cons case tends to fall out.' },
        { sample: `count :: Char -> String -> Int
count _ []     = 0
count c (x:xs) = (if x == c then 1 else 0) + count c xs
` },
        { p: 'The underscore is a pattern that matches anything and binds nothing — in the empty case the character is irrelevant, and saying so is clearer than naming a variable you never use.' },
      ]},

      { kind: 'read', blocks: [
        { h: 'Carrying state forward' },
        { p: 'count builds its answer on the way back out of the recursion: nothing is added up until the list bottoms out. The other style carries the answer forward in an extra argument, which is how you write anything that behaves like a running total or a stack.' },
        { sample: `depth :: String -> Int -> Int
depth []     d = d
depth (c:cs) d
  | c == '('  = depth cs (d + 1)
  | c == ')'  = depth cs (d - 1)
  | otherwise = depth cs d
` },
        { p: 'd is the state. Each step consumes one character and passes an updated d along; when the input runs out, the state is the answer. A bracket checker is this with a list in place of the number — push the opener, and on a closer check that the top of the stack is its partner.' },
        { h: 'Check the library first' },
        { p: 'Before writing a recursive function, check whether the standard library already wrote it. Walking two lists in step is common enough to have a name.' },
        { sample: `differences :: String -> String -> [Bool]
differences = zipWith (/=)
` },
        { p: 'zipWith applies a two-argument function to matching positions and stops at the shorter list. Counting the Trues in that result — filter id, then length — is most of a Hamming distance.' },
        { tip: 'Because zipWith stops at the shorter list, it will not notice that the inputs were different lengths; it will just quietly compare the overlap. If unequal lengths are an error, compare the lengths yourself before you get there.' },
      ]},

      { kind: 'exercise', slug: 'hamming' },
      { kind: 'exercise', slug: 'matching-brackets', aside: [
        { p: 'Pattern: an explicit stack. Push on an opener, pop and compare on a closer, and the input is balanced only if the stack ends empty. In Haskell the stack is just a list carried as an argument, exactly like d above.' },
        { p: 'A closer arriving when the stack is empty is a failure too, not just an empty stack at the end.' },
      ]},
    ],
  },

  {
    id: 'map-filter',
    title: 'map, filter, comprehensions',
    blurb: 'Transform and select without writing the recursion.',
    steps: [
      { kind: 'read', blocks: [
        { h: 'map' },
        { p: 'Most list recursion you would write by hand is one of two shapes: change every element, or keep some of them. Those have names, and using them says what you meant rather than how the loop went.' },
        { sample: `import Data.Char (toUpper)

shout :: String -> String
shout = map toUpper
` },
        { p: 'Note there is no argument on the left. shout is defined as *being* the function map toUpper rather than as what it does to a string. This is point-free style, and it reads well when the definition really is just a pipeline.' },
        { h: 'filter and comprehensions' },
        { p: 'filter keeps the elements satisfying a predicate. When you want to transform and select at once, a list comprehension does both, and is often the more readable of the two.' },
        { sample: `evensA :: [Int] -> [Int]
evensA = filter even

evensB :: [Int] -> [Int]
evensB xs = [x | x <- xs, even x]
` },
        { p: 'The same function twice. Read the comprehension as: collect x, where x is drawn from xs, keeping those where even x holds.' },
        { sample: `import Data.Char (isAlpha, toLower)

letters :: String -> String
letters s = [toLower c | c <- s, isAlpha c]
` },
        { p: 'Here the comprehension earns its place: filtering to alphabetic characters and lowercasing them in one pass. Written with map and filter it would be map toLower (filter isAlpha s) — fine, but you have to read it right to left.' },
        { tip: 'A comprehension can also draw from a range rather than an existing list: [n | n <- [1 .. limit - 1], n `rem` 3 == 0]. That pattern solves more of these problems than you would guess.' },
      ]},

      { kind: 'read', blocks: [
        { h: 'Cutting a string into words' },
        { p: 'One more tool, because two of the exercises need it and nothing so far provides it: cutting a string into words. words splits on whitespace and throws away the gaps, but it only knows about whitespace — punctuation is left stuck to the word.' },
        { p: 'The trick is to make the punctuation *be* whitespace first, with a comprehension, and let words do the rest.' },
        { sample: `import Data.Char (isAlpha)

wordsOf :: String -> [String]
wordsOf s = words [if isAlpha c || c == '\\'' then c else ' ' | c <- s]
` },
        { p: 'Every character that is not a letter becomes a space, so hyphens and underscores split a word in two while apostrophes, kept deliberately, do not. words then collapses the runs of spaces, and empty pieces never survive.' },
        { h: 'Once you have the words' },
        { p: 'Once a phrase is a list of words, taking one character from each is a map — and the first character of a word is head, which is safe here only because words never yields an empty one.' },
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
        { h: 'One value out of a list' },
        { p: 'map and filter give you a list back. When you want *one* value out of a list — a sum, a maximum, a string, a count — that is a fold, and it is the most useful function in the language to have properly in your hands.' },
        { code: 'foldr :: (a -> b -> b) -> b -> [a] -> b' },
        { p: 'Read the three arguments as: how to combine one element with the answer for the rest, the answer for the empty list, and the list. Those are exactly the two equations you were writing by hand in the last lesson, handed over as arguments.' },
        { sample: `mySum :: [Int] -> Int
mySum = foldr (+) 0
` },
        { p: 'Combine with (+), start from 0. sum, product, length, and, or and concat are all this function with a different combining step and a different starting value.' },
        { p: 'maximum is the same shape with a piece missing: there is no number that is neutral for "the bigger of these two", so there is nothing to start from and an empty list has no answer at all. That variant is foldr1, and it rejects the empty list rather than inventing a result.' },
        { h: 'Which way the nesting goes' },
        { p: 'foldr associates to the right, building its result from the end of the list backwards. foldl goes the other way, carrying an accumulator forward — the same shape as the depth function in the last lesson. When the combining operation is not symmetric the difference is visible, and you can exploit it.' },
        { figure: `foldr (+) 0 [1,2,3]

    1 + (2 + (3 + 0))
                  ^ the starting value

foldl (+) 0 [1,2,3]

    ((0 + 1) + 2) + 3
      ^ the starting value` },
        { p: 'Same numbers, opposite nesting. With (+) the answer is 6 either way, because addition does not care. With an operator that does care, the two give different results — and picking the one whose nesting matches the problem is usually easier than fighting the other into shape.' },
        { h: 'Reverse, as a fold' },
        { sample: `myReverse :: [a] -> [a]
myReverse = foldl (flip (:)) []
` },
        { p: 'Worth sitting with. (:) puts an element on the front of a list; flip swaps its arguments so it takes the list first. Fold that over a list from the left and each element lands in front of everything seen so far, which is a reversal — the entire definition, with no recursion written out.' },
      ]},

      { kind: 'read', blocks: [
        { h: 'The best candidate so far' },
        { p: 'The accumulator does not have to be a number. It can be the best candidate so far, which turns a search into a fold.' },
        { sample: `longest :: [String] -> String
longest = foldr pick ""
  where pick s best = if length s > length best then s else best
` },
        { h: 'Scoring' },
        { p: 'A common variation is scoring: give each element a value, then add the values up. The per-element part is an ordinary function — usually guards over a table of cases — and the fold is what turns it into a total.' },
        { sample: `import Data.Char (toLower)

vowelScore :: Char -> Int
vowelScore c
  | toLower c \`elem\` "aeiou" = 2
  | otherwise                = 1

wordScore :: String -> Int
wordScore = foldr (\\c total -> vowelScore c + total) 0
` },
        { p: 'The backslash makes a lambda: an unnamed function taking the current character and the total for the rest. Separating "what is one element worth" from "add them up" keeps both halves small, and it is why growing the table later costs nothing.' },
        { code: 'wordScore w = sum (map vowelScore w)' },
        { p: 'That is the same function again — map to turn each element into a number, then a fold to collapse them. Either reads fine; use whichever makes the two halves more obvious.' },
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
        { h: 'What a total function is' },
        { p: 'A total function returns a sensible answer for every input its type allows. Where another language would throw, or return null, or return -1 and hope you check, Haskell changes the return type to say so.' },
        { sample: `safeDiv :: Int -> Int -> Maybe Int
safeDiv _ 0 = Nothing
safeDiv a b = Just (a \`quot\` b)
` },
        { p: 'The type now tells the truth about the function, and callers cannot use the result without deciding what to do about Nothing. That is the whole point: the failure case stops being something you might forget.' },
        { h: 'The cost of combining two' },
        { p: 'The cost lands when you combine two of them, because you have to unwrap both. Written out longhand it is a nest of cases.' },
        { sample: `addMaybes :: Maybe Int -> Maybe Int -> Maybe Int
addMaybes ma mb =
  case ma of
    Nothing -> Nothing
    Just a  -> case mb of
                 Nothing -> Nothing
                 Just b  -> Just (a + b)
` },
        { p: 'Verbose, but nothing is hidden — and this is the shape you will write when transcribing a list element by element, where any single failure has to sink the whole result.' },
      ]},

      { kind: 'read', blocks: [
        { h: 'Validate once, up front' },
        { p: 'Often you can avoid the nesting entirely by checking the precondition once, up front, and only then doing the work that cannot fail. When it applies this is much the clearer option.' },
        { sample: `allDigits :: String -> Maybe String
allDigits s
  | all (\`elem\` "0123456789") s = Just s
  | otherwise                   = Nothing
` },
        { p: 'One guard, one traversal, no nesting. The backticked section (`elem` "0123456789") is a function still waiting for its first argument — a character — which is exactly what all wants to be handed.' },
        { p: 'That shape generalises: validate the whole input against a set of allowed characters, and everything after the guard can assume it is well-formed.' },
        { h: 'Data.Maybe' },
        { p: 'Data.Maybe is there when you want it. fromMaybe supplies a default, and mapMaybe maps and drops the failures in one pass.' },
        { sample: `import Data.Maybe (fromMaybe, mapMaybe)

orZero :: Maybe Int -> Int
orZero = fromMaybe 0

heads :: [[a]] -> [a]
heads = mapMaybe firstOf
  where
    firstOf []      = Nothing
    firstOf (x : _) = Just x
` },
        { tip: 'You will rarely need either in this path — case and guards cover almost everything these problems ask for, and being explicit about the Nothing usually reads better than hiding it.' },
      ]},

      { kind: 'exercise', slug: 'rna-transcription' },
      { kind: 'exercise', slug: 'collatz-conjecture' },
      { kind: 'exercise', slug: 'nucleotide-count' },
      { kind: 'exercise', slug: 'binary-search', aside: [
        { p: 'Pattern: halve the search space. Maybe is the right return type because the value may be absent, and the recursion carries the surviving bounds as arguments — the accumulator idea again, with two numbers instead of one.' },
        { p: 'The list is indexed with (!!), and the answer is an index into the original list, so the bounds have to stay absolute rather than being re-based on each half.' },
      ]},
    ],
  },

  {
    id: 'data-list',
    title: 'The Data.List toolkit',
    blurb: 'sort, group, nub, lookup — and why there is no Data.Map here.',
    steps: [
      { kind: 'read', blocks: [
        { h: 'No Data.Map here' },
        { p: 'This app runs on MicroHs, a Haskell subset, and it has no Data.Map and no Data.Set. That sounds like a hardship and mostly is not: for the sizes these problems deal in, a sorted list or a list of pairs is fine, and the code is often shorter.' },

        { h: 'Canonical forms' },
        { p: 'The move to learn is reducing a value to a canonical form — a form where two things that should count as equal become literally equal — and then just using ==.' },
        { sample: `import Data.List (sort)

sameLetters :: String -> String -> Bool
sameLetters a b = sort a == sort b
` },
        { p: 'Two words are anagrams exactly when their sorted letters match. Sorting throws away the ordering, which is precisely the information that should not matter.' },
        { h: 'group, and what sorting first buys' },
        { p: 'group collects *adjacent* equal elements into sublists. That word does all the work: on its own group gives you runs, and after a sort it gives you a frequency table — the job you would otherwise reach for a Map to do.' },
        { figure: `            "mississippi"
  sort  →   "iiiimppssss"
  group →   ["iiii","m","pp","ssss"]
  map   →   [('i',4),('m',1),
             ('p',2),('s',4)]

without the sort, group only sees
adjacent characters:

  group "aaabbc" = ["aaa","bb","c"]` },
        { sample: `import Data.List (sort, group)

runs :: String -> [(Char, Int)]
runs s = map (\\g -> (head g, length g)) (group s)

frequencies :: String -> [(Char, Int)]
frequencies s = runs (sort s)
` },
        { p: 'One function, two uses, and the only difference is whether you sort first. head g is safe here because group never produces an empty group.' },
      ]},

      { kind: 'read', blocks: [
        { h: 'Association lists' },
        { p: 'The other half of the missing-Map toolkit is the association list: a list of pairs, searched with lookup. It is linear rather than logarithmic, and on a table of a few dozen entries that is a distinction without a difference.' },
        { sample: `scoreOf :: Char -> Int
scoreOf c =
  case lookup c table of
    Just n  -> n
    Nothing -> 0
  where table = [('a', 1), ('b', 3), ('c', 3), ('q', 10)]
` },
        { p: 'lookup returns Maybe, so the missing case has to be handled rather than assumed — the previous lesson showing up in ordinary code. Note that the table is data, not control flow: extending it does not change a line of the logic around it.' },
        { tip: 'nub removes duplicates and is quadratic — it compares every element against everything kept so far. On these inputs that is irrelevant. On a large list it would not be, and the fix is to sort first and then discard adjacent equals.' },
      ]},

      { kind: 'exercise', slug: 'isogram' },
      { kind: 'exercise', slug: 'anagram', aside: [
        { p: 'Pattern: canonical form. Lowercase both sides, sort them, and compare those.' },
        { p: 'Watch the edge case: a word is not an anagram of itself. Because the comparison is case-insensitive, that exclusion has to be on the lowercased forms too — otherwise "Orchestra" would count as an anagram of "orchestra".' },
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
        { h: 'Nothing happens until it is demanded' },
        { p: 'Haskell does not evaluate anything until the answer is demanded. The practical consequence is that a list does not have to be finite: you can define all of something and let the consumer decide how much of it to look at.' },
        { sample: `naturals :: [Int]
naturals = [1 ..]

firstFive :: [Int]
firstFive = take 5 naturals
` },
        { figure: `[1 ..] is a promise, not a list.

  take 3 [1 ..]
    demands 1 ......... built
    demands 2 ......... built
    demands 3 ......... built
    stops
    4, 5, 6, …    never built at all` },
        { p: 'Nothing hangs, because nothing has been asked for yet. Definition and consumption are separate: naturals says what the sequence is, take says how much of it matters here.' },
        { tip: 'This lesson has no counterpart in the OCaml path, because OCaml is strict: an expression runs when control reaches it, so an OCaml list is always fully built and [1 ..] has nothing to correspond to. The technique survives, but you have to ask for it — a separate Seq type whose elements are produced on demand, which is the last lesson over there.' },

        { h: 'iterate' },
        { p: 'iterate is the workhorse: hand it a step function and a starting point, and it gives you the infinite list of repeated applications — x, f x, f (f x), and so on. Anything defined by "and then do that again" fits.' },
        { sample: `powers :: [Int]
powers = iterate (* 2) 1

smallSquares :: [Int]
smallSquares = takeWhile (< 100) (map (\\n -> n * n) [1 ..])
` },
        { p: 'powers is 1, 2, 4, 8, … indefinitely. smallSquares maps over an infinite list and stops when takeWhile sees its first failure — which is fine only because the squares are increasing, so a failure really does mean there are no more.' },
        { h: 'Each item from the one before' },
        { p: 'The classic use is a sequence where each item is built from the one before it. A row of Pascal\'s triangle is the row above added to itself, shifted one place — which is a zipWith over two shifted copies of the same list.' },
        { figure: `row above          1   3   3   1

  0 : r          0   1   3   3   1
  r ++ [0]       1   3   3   1   0
  zipWith (+)    1   4   6   4   1` },
        { p: 'Padding with a zero at each end makes the two copies the same length and puts the edge 1s in the right place for free. That step function plus iterate is the whole triangle.' },
      ]},

      { kind: 'read', blocks: [
        { h: 'The one shape that hangs' },
        { p: 'The one thing that will genuinely hang your iPad is asking for a fixed number of results from a filter over an infinite list, when there are not that many left to find.' },
        { code: 'take 5 (filter even primes)' },
        { p: 'take 5 waits for a fifth even prime. There is exactly one, so after finding 2 the search runs forever, testing bigger and bigger primes, with no output and no error. Nothing is wrong with the code — it is doing exactly what it was told.' },
        { h: 'takeWhile instead' },
        { p: 'takeWhile over the same list stops on its own, because it gives up at the first element that fails rather than waiting for a count to be met. It is almost always what you actually meant.' },
        { code: 'length (takeWhile (< 100) primes)' },
        { tip: 'This is not hypothetical — it is the bug verify-problems.js was written to catch, found in an early version of the sieve tests. If a run never finishes, suspect this shape first.' },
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
        { h: 'Moving between representations' },
        { p: 'Several of these problems come down to moving between representations: a character and its code point, a number and its digits, an integer and the flags packed into it. Data.Char and Data.Bits cover all three, and MicroHs has both.' },

        { h: 'Alphabet arithmetic' },
        { p: 'ord turns a Char into its Int code point and chr turns it back. Arithmetic relative to a base character is how you do anything alphabet-shaped.' },
        { figure: `ord maps letters to code points:

    a    b    c   ...    x    y    z
   97   98   99   ...  120  121  122

subtract ord 'a' for positions:

    a    b    c   ...    x    y    z
    0    1    2   ...   23   24   25

do the arithmetic there, wrap with
\`rem\` 26, then chr (ord 'a' + p).` },
        { sample: `import Data.Char (ord, chr, isAsciiLower)

shift :: Int -> Char -> Char
shift n c
  | isAsciiLower c = chr (ord 'a' + wrap (ord c - ord 'a' + n))
  | otherwise      = c
  where wrap i = ((i \`rem\` 26) + 26) \`rem\` 26
` },
        { p: 'Two details are load-bearing. The guard is isAsciiLower, not isAlpha: an uppercase letter would pass isAlpha and then produce nonsense, because ord c - ord \'a\' assumes a lowercase base. And wrap adds 26 before the second rem, because rem keeps the sign of its left operand — without it, shifting backwards past \'a\' lands outside the alphabet.' },
        { p: 'Mirroring the alphabet instead of rotating it is the same manoeuvre with a subtraction: ord \'z\' - (ord c - ord \'a\') maps a to z, b to y, and needs no wrapping at all.' },
        { h: 'Fixed-size groups' },
        { p: 'One more piece those ciphers need: cutting the output into fixed-size groups. There is no library function for it, and the recursion is three lines.' },
        { sample: `chunk :: Int -> [a] -> [[a]]
chunk _ [] = []
chunk n xs = take n xs : chunk n (drop n xs)

grouped :: String -> String
grouped s = unwords (chunk 5 s)
` },
        { p: 'take and drop both cope with a list shorter than n, so the final short group needs no special case, and the empty-list equation stops the recursion. unwords then joins the groups with single spaces.' },
        { tip: 'chunk 0 would loop forever: take 0 gives an empty group, drop 0 gives back the whole list, and it never reaches the base case. Guard the caller rather than the function if there is any chance of a zero.' },
      ]},

      { kind: 'read', blocks: [
        { h: 'A number as its digits' },
        { p: 'For digits, the shortest honest route is via the decimal representation: show the number, then convert each character.' },
        { sample: `import Data.Char (digitToInt)

digitsOf :: Int -> [Int]
digitsOf n = map digitToInt (show n)
` },
        { p: 'Once you have [Int], length gives the digit count and a fold gives the total — everything an Armstrong number needs. Raising to a power is (^), which takes an integral exponent.' },
        { tip: 'This only behaves for non-negative numbers: show (-12) starts with a minus sign, and digitToInt rejects it at runtime rather than at compile time. Guard the negative case rather than debugging it later.' },
        { h: 'An integer as a set of flags' },
        { p: 'When an integer is being used as a set of flags, testBit asks whether a given bit is set, counting from 0 at the least significant end. A comprehension over the bit positions turns the whole thing into a list.' },
        { sample: `import Data.Bits (testBit)

setFlags :: Int -> [Int]
setFlags score = [i | i <- [0 .. 7], testBit score i]
` },
        { p: 'The range [0 .. 7] is doing real work. It is what makes bits above the eighth get ignored rather than counted — 257 is bit 0 and bit 8, and only bit 0 means anything. It is also what makes this terminate at all: with [0 ..] the comprehension would keep looking for set bits forever.' },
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
        { h: 'What the last two problems are for' },
        { p: 'These last two do not teach you anything new about the language. Everything they need — guards, folds, comprehensions, assoc lists — you have already seen. What they ask for is picking the right shape of solution, which is the part that stays hard after the syntax stops being.' },
        { p: 'Each comes with a note on the pattern it wants. Read it, then look away and try to reconstruct why that shape fits before you start typing.' },
      ]},

      { kind: 'exercise', slug: 'luhn', aside: [
        { p: 'Pattern: process digits from the right. The doubling rule counts from the end, so reverse first and it becomes "every odd index" — which zipWith over [0 ..] expresses directly.' },
        { figure: `  "059"        digits  0  5  9

  reversed             9  5  0
  index                0  1  2
  doubled?             n  y  n
  contributes          9  1  0
                       ───────
  total 10 -> 10 \`rem\` 10 == 0` },
        { p: 'A doubled digit over 9 has its digits added, which is the same as subtracting 9: 5 doubles to 10, and 1 + 0 is 1.' },
        { p: 'Do the validation before the arithmetic: strip spaces, reject anything left under two characters, reject any non-digit. Getting those out of the way first leaves a clean list of digits to fold.' },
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
