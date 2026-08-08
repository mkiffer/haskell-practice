// Problems are pure data so the set can grow without touching the runner.
// Each test is [name, Haskell expression, expected Haskell literal]; buildSpec assembles
// them into a Spec module that imports the learner's Solution.
//
// Constraints worth remembering when adding problems:
//   * MicroHs has no Data.Map / Data.Set. Use sort/group/assoc lists.
//   * Every expression must terminate. `take n (filter p anInfiniteList)` will hang forever
//     once the matching elements run out — prefer takeWhile on a bounded prefix.
//   * Expected values need Eq and Show.
// Run `node verify-problems.js` after editing: it checks every problem against a reference
// solution and must be green.

const PROBLEMS = [
  // ---------------------------------------------------------------- warm-up
  {
    slug: 'two-fer', title: 'Two Fer', tier: 'Warm-up',
    blurb: 'Given a name, say "One for X, one for me." With no name, "One for you, one for me."',
    stub: `module Solution where

twoFer :: Maybe String -> String
twoFer name = error "implement me"
`,
    tests: [
      ['no name given', 'twoFer Nothing', '"One for you, one for me."'],
      ['a name given', 'twoFer (Just "Alice")', '"One for Alice, one for me."'],
      ['another name', 'twoFer (Just "Bob")', '"One for Bob, one for me."'],
    ],
  },
  {
    slug: 'leap', title: 'Leap Year', tier: 'Warm-up',
    blurb: 'A year is a leap year if divisible by 4, except centuries, unless divisible by 400.',
    stub: `module Solution where

isLeap :: Int -> Bool
isLeap year = error "implement me"
`,
    tests: [
      ['year divisible by 4 is a leap year', 'isLeap 1996', 'True'],
      ['year not divisible by 4 is not', 'isLeap 1997', 'False'],
      ['century is not a leap year', 'isLeap 1900', 'False'],
      ['year divisible by 400 is', 'isLeap 2000', 'True'],
      ['2024 is a leap year', 'isLeap 2024', 'True'],
    ],
  },
  {
    slug: 'reverse-string', title: 'Reverse String', tier: 'Warm-up',
    blurb: 'Reverse a string. Try it with a fold rather than the built-in reverse.',
    stub: `module Solution where

reverseString :: String -> String
reverseString s = error "implement me"
`,
    tests: [
      ['reverses a word', 'reverseString "robot"', '"tobor"'],
      ['reverses a sentence', 'reverseString "Hello, World!"', '"!dlroW ,olleH"'],
      ['empty string', 'reverseString ""', '""'],
      ['single character', 'reverseString "x"', '"x"'],
      ['palindrome is unchanged', 'reverseString "racecar"', '"racecar"'],
    ],
  },
  {
    slug: 'rna-transcription', title: 'RNA Transcription', tier: 'Warm-up',
    blurb: 'Transcribe DNA to RNA: G→C, C→G, T→A, A→U. Any other character means Nothing.',
    stub: `module Solution where

toRna :: String -> Maybe String
toRna dna = error "implement me"
`,
    tests: [
      ['empty strand', 'toRna ""', 'Just ""'],
      ['transcribes all four', 'toRna "ACGT"', 'Just "UGCA"'],
      ['longer strand', 'toRna "GATTACA"', 'Just "CUAAUGU"'],
      ['invalid nucleotide', 'toRna "ACGTX"', 'Nothing'],
    ],
  },
  {
    slug: 'hamming', title: 'Hamming Distance', tier: 'Warm-up',
    blurb: 'Count differing positions in two equal-length strands. Different lengths → Nothing.',
    stub: `module Solution where

distance :: String -> String -> Maybe Int
distance a b = error "implement me"
`,
    tests: [
      ['identical strands', 'distance "GGACG" "GGACG"', 'Just 0'],
      ['one difference', 'distance "A" "G"', 'Just 1'],
      ['several differences', 'distance "GGACG" "GGTCC"', 'Just 2'],
      ['empty strands', 'distance "" ""', 'Just 0'],
      ['unequal lengths', 'distance "AAA" "AA"', 'Nothing'],
    ],
  },

  // ---------------------------------------------------------- lists & folds
  {
    slug: 'isogram', title: 'Isogram', tier: 'Lists & folds',
    blurb: 'An isogram has no repeating letters. Ignore case, spaces and hyphens.',
    stub: `module Solution where

import Data.Char (toLower, isAlpha)
import Data.List (nub)

isIsogram :: String -> Bool
isIsogram s = error "implement me"
`,
    tests: [
      ['empty string', 'isIsogram ""', 'True'],
      ['simple isogram', 'isIsogram "subdermatoglyphic"', 'True'],
      ['repeated letter', 'isIsogram "eleven"', 'False'],
      ['ignores case', 'isIsogram "Alphabet"', 'False'],
      ['hyphens and spaces ignored', 'isIsogram "thumbscrew-japingly"', 'True'],
    ],
  },
  {
    slug: 'pangram', title: 'Pangram', tier: 'Lists & folds',
    blurb: 'A pangram uses every letter of the alphabet at least once.',
    stub: `module Solution where

import Data.Char (toLower)

isPangram :: String -> Bool
isPangram s = error "implement me"
`,
    tests: [
      ['empty string', 'isPangram ""', 'False'],
      ['the classic', 'isPangram "the quick brown fox jumps over the lazy dog"', 'True'],
      ['missing one letter', 'isPangram "abcdefghijklmnopqrstuvwxy"', 'False'],
      ['mixed case', 'isPangram "The Quick Brown Fox Jumps Over The Lazy Dog"', 'True'],
    ],
  },
  {
    slug: 'acronym', title: 'Acronym', tier: 'Lists & folds',
    blurb: 'Convert a phrase to its acronym. Punctuation separates words; apostrophes do not.',
    stub: `module Solution where

import Data.Char (toUpper, isAlpha)

abbreviate :: String -> String
abbreviate phrase = error "implement me"
`,
    tests: [
      ['basic', 'abbreviate "Portable Network Graphics"', '"PNG"'],
      ['lowercase words', 'abbreviate "Ruby on Rails"', '"ROR"'],
      ['punctuation', 'abbreviate "First In, First Out"', '"FIFO"'],
      ['underscores', 'abbreviate "The Road _Not_ Taken"', '"TRNT"'],
      ['hyphenated', 'abbreviate "Complementary metal-oxide semiconductor"', '"CMOS"'],
    ],
  },
  {
    slug: 'scrabble-score', title: 'Scrabble Score', tier: 'Lists & folds',
    blurb: 'Score a word: AEIOULNRST=1, DG=2, BCMP=3, FHVWY=4, K=5, JX=8, QZ=10.',
    stub: `module Solution where

import Data.Char (toUpper)

scoreWord :: String -> Int
scoreWord word = error "implement me"
`,
    tests: [
      ['empty word', 'scoreWord ""', '0'],
      ['single letter', 'scoreWord "a"', '1'],
      ['a valuable letter', 'scoreWord "q"', '10'],
      ['a short word', 'scoreWord "cabbage"', '14'],
      ['case insensitive', 'scoreWord "OxyphenButazone"', '41'],
    ],
  },
  {
    slug: 'difference-of-squares', title: 'Difference of Squares', tier: 'Lists & folds',
    blurb: 'Square of the sum vs sum of the squares of the first N natural numbers.',
    stub: `module Solution where

squareOfSum :: Int -> Int
squareOfSum n = error "implement me"

sumOfSquares :: Int -> Int
sumOfSquares n = error "implement me"

differenceOfSquares :: Int -> Int
differenceOfSquares n = error "implement me"
`,
    tests: [
      ['square of sum 5', 'squareOfSum 5', '225'],
      ['sum of squares 5', 'sumOfSquares 5', '55'],
      ['difference 5', 'differenceOfSquares 5', '170'],
      ['difference 10', 'differenceOfSquares 10', '2640'],
      ['difference 1', 'differenceOfSquares 1', '0'],
    ],
  },
  {
    slug: 'sum-of-multiples', title: 'Sum of Multiples', tier: 'Lists & folds',
    blurb: 'Sum all unique multiples of the given factors below the limit.',
    stub: `module Solution where

sumOfMultiples :: [Int] -> Int -> Int
sumOfMultiples factors limit = error "implement me"
`,
    tests: [
      ['3 and 5 below 10', 'sumOfMultiples [3,5] 10', '23'],
      ['3 and 5 below 20', 'sumOfMultiples [3,5] 20', '78'],
      ['no factors', 'sumOfMultiples [] 10', '0'],
      // 2+3+4+6+8+9+10+12+14+15+16+18 = 117 (each multiple counted once)
      ['overlapping multiples counted once', 'sumOfMultiples [2,3,4] 20', '117'],
      ['factor larger than limit', 'sumOfMultiples [100] 10', '0'],
    ],
  },

  // ---------------------------------------------------------- real thinking
  {
    slug: 'anagram', title: 'Anagram', tier: 'Real thinking',
    blurb: 'Find anagrams of a word in a candidate list. Case-insensitive; a word is not its own anagram.',
    stub: `module Solution where

import Data.Char (toLower)
import Data.List (sort)

anagramsFor :: String -> [String] -> [String]
anagramsFor word candidates = error "implement me"
`,
    tests: [
      ['no matches', 'anagramsFor "diaper" ["hello","world","zombies"]', '[]'],
      ['detects anagrams', 'anagramsFor "listen" ["enlists","google","inlets","banana"]', '["inlets"]'],
      ['several anagrams', 'anagramsFor "allergy" ["gallery","ballerina","regally"]', '["gallery","regally"]'],
      ['identical word is not an anagram', 'anagramsFor "corn" ["corn","dark","rocn"]', '["rocn"]'],
      ['case insensitive', 'anagramsFor "Orchestra" ["cartHorse"]', '["cartHorse"]'],
    ],
  },
  {
    slug: 'nucleotide-count', title: 'Nucleotide Count', tier: 'Real thinking',
    blurb: 'Count A, C, G, T in a strand — in that order. Any other character means Nothing. (No Data.Map here!)',
    stub: `module Solution where

nucleotideCounts :: String -> Maybe [(Char, Int)]
nucleotideCounts strand = error "implement me"
`,
    tests: [
      ['empty strand', 'nucleotideCounts ""', "Just [('A',0),('C',0),('G',0),('T',0)]"],
      ['one of each', 'nucleotideCounts "ACGT"', "Just [('A',1),('C',1),('G',1),('T',1)]"],
      ['a real strand', 'nucleotideCounts "AAGGTTTT"', "Just [('A',2),('C',0),('G',2),('T',4)]"],
      ['invalid nucleotide', 'nucleotideCounts "AGXXACT"', 'Nothing'],
    ],
  },
  {
    slug: 'run-length-encoding', title: 'Run-Length Encoding', tier: 'Real thinking',
    blurb: 'Compress a string into (character, count) pairs. Data.List.group is your friend.',
    stub: `module Solution where

import Data.List (group)

encode :: String -> [(Char, Int)]
encode s = error "implement me"
`,
    tests: [
      ['empty string', 'encode ""', '[]'],
      ['single run', 'encode "aaa"', "[('a',3)]"],
      ['mixed runs', 'encode "aaabbc"', "[('a',3),('b',2),('c',1)]"],
      ['no repeats', 'encode "abc"', "[('a',1),('b',1),('c',1)]"],
    ],
  },
  {
    slug: 'atbash-cipher', title: 'Atbash Cipher', tier: 'Real thinking',
    blurb: 'Mirror the alphabet (a↔z), drop punctuation, lowercase it, and group into fives.',
    stub: `module Solution where

import Data.Char (toLower, isAlpha, isDigit, ord, chr)

encodeAtbash :: String -> String
encodeAtbash s = error "implement me"
`,
    tests: [
      ['a word', 'encodeAtbash "test"', '"gvhg"'],
      ['capitals are lowercased', 'encodeAtbash "Hello"', '"svool"'],
      ['grouped into fives', 'encodeAtbash "mindblowingly"', '"nrmwy oldrm tob"'],
      ['digits are kept', 'encodeAtbash "Testing,1 2 3, testing."', '"gvhgr mt123 gvhgr mt"'],
    ],
  },
  {
    slug: 'luhn', title: 'Luhn', tier: 'Real thinking',
    blurb: 'Validate a number by the Luhn formula: double every second digit from the right.',
    stub: `module Solution where

import Data.Char (isDigit, isSpace, digitToInt)

isValid :: String -> Bool
isValid s = error "implement me"
`,
    tests: [
      ['single digit is invalid', 'isValid "1"', 'False'],
      ['a valid number', 'isValid "059"', 'True'],
      ['an invalid number', 'isValid "059a"', 'False'],
      ['valid with spaces', 'isValid "4539 3195 0343 6467"', 'True'],
      ['invalid credit card', 'isValid "8273 1232 7352 0569"', 'False'],
      ['punctuation is invalid', 'isValid "055-444-285"', 'False'],
    ],
  },
  {
    slug: 'raindrops', title: 'Raindrops', tier: 'Real thinking',
    blurb: 'Pling for a factor of 3, Plang for 5, Plong for 7; otherwise the number itself.',
    stub: `module Solution where

raindrops :: Int -> String
raindrops n = error "implement me"
`,
    tests: [
      ['no factors', 'raindrops 34', '"34"'],
      ['factor of 3', 'raindrops 9', '"Pling"'],
      ['factor of 5', 'raindrops 25', '"Plang"'],
      ['factor of 7', 'raindrops 49', '"Plong"'],
      ['3 and 5', 'raindrops 15', '"PlingPlang"'],
      ['3, 5 and 7', 'raindrops 105', '"PlingPlangPlong"'],
    ],
  },
  {
    slug: 'armstrong-numbers', title: 'Armstrong Numbers', tier: 'Real thinking',
    blurb: 'An Armstrong number equals the sum of its own digits each raised to the number of digits.',
    stub: `module Solution where

import Data.Char (digitToInt)

isArmstrong :: Int -> Bool
isArmstrong n = error "implement me"
`,
    tests: [
      ['single digit', 'isArmstrong 5', 'True'],
      ['two digits are never Armstrong', 'isArmstrong 10', 'False'],
      ['three digit number', 'isArmstrong 153', 'True'],
      ['not an Armstrong number', 'isArmstrong 100', 'False'],
      ['four digits', 'isArmstrong 9474', 'True'],
    ],
  },
  {
    slug: 'collatz-conjecture', title: 'Collatz Conjecture', tier: 'Real thinking',
    blurb: 'Count steps to reach 1: halve if even, else 3n+1. Zero or negative → Nothing.',
    stub: `module Solution where

collatzSteps :: Int -> Maybe Int
collatzSteps n = error "implement me"
`,
    tests: [
      ['one is already there', 'collatzSteps 1', 'Just 0'],
      ['sixteen', 'collatzSteps 16', 'Just 4'],
      ['twelve', 'collatzSteps 12', 'Just 9'],
      ['the famous 27', 'collatzSteps 27', 'Just 111'],
      ['zero is an error', 'collatzSteps 0', 'Nothing'],
      ['negative is an error', 'collatzSteps (-5)', 'Nothing'],
    ],
  },

  // ------------------------------------------------------ laziness & recursion
  {
    slug: 'sieve', title: 'Sieve of Eratosthenes', tier: 'Laziness & recursion',
    blurb: 'Produce an infinite list of primes. Laziness makes this delightful.',
    stub: `module Solution where

primes :: [Int]
primes = error "implement me"
`,
    tests: [
      ['first prime', 'head primes', '2'],
      ['first ten primes', 'take 10 primes', '[2,3,5,7,11,13,17,19,23,29]'],
      ['25th prime', 'primes !! 24', '97'],
      // Must stay terminating: `take n (filter p primes)` would hang once matches run out.
      ['25 primes below 100', 'length (takeWhile (< 100) primes)', '25'],
    ],
  },
  {
    slug: 'pascals-triangle', title: "Pascal's Triangle", tier: 'Laziness & recursion',
    blurb: 'Build the triangle. Each row is the previous one added to itself, shifted — try iterate.',
    stub: `module Solution where

rows :: Int -> [[Int]]
rows n = error "implement me"
`,
    tests: [
      ['zero rows', 'rows 0', '[]'],
      ['one row', 'rows 1', '[[1]]'],
      ['three rows', 'rows 3', '[[1],[1,1],[1,2,1]]'],
      ['fifth row', 'rows 5 !! 4', '[1,4,6,4,1]'],
      ['tenth row', 'rows 10 !! 9', '[1,9,36,84,126,126,84,36,9,1]'],
    ],
  },
  {
    slug: 'prime-factors', title: 'Prime Factors', tier: 'Laziness & recursion',
    blurb: 'Return the prime factors of a number, in ascending order, with repeats.',
    stub: `module Solution where

primeFactors :: Int -> [Int]
primeFactors n = error "implement me"
`,
    tests: [
      ['one has no factors', 'primeFactors 1', '[]'],
      ['a prime', 'primeFactors 2', '[2]'],
      ['a square', 'primeFactors 9', '[3,3]'],
      ['a composite', 'primeFactors 60', '[2,2,3,5]'],
      ['a large one', 'primeFactors 901255', '[5,17,23,461]'],
    ],
  },
  {
    slug: 'matching-brackets', title: 'Matching Brackets', tier: 'Laziness & recursion',
    blurb: 'Are all brackets paired and correctly nested? A stack is the natural tool.',
    stub: `module Solution where

isPaired :: String -> Bool
isPaired s = error "implement me"
`,
    tests: [
      ['empty string', 'isPaired ""', 'True'],
      ['simple pair', 'isPaired "()"', 'True'],
      ['unclosed', 'isPaired "(("', 'False'],
      ['correctly nested', 'isPaired "{[()]}"', 'True'],
      ['crossed wires', 'isPaired "{[(])}"', 'False'],
      ['with other text', 'isPaired "(a[b]{c})"', 'True'],
    ],
  },

  // ------------------------------------------------------------------ stretch
  {
    slug: 'roman-numerals', title: 'Roman Numerals', tier: 'Stretch',
    blurb: 'Convert a number to Roman numerals. A lookup table plus greedy subtraction goes a long way.',
    stub: `module Solution where

toRoman :: Int -> String
toRoman n = error "implement me"
`,
    tests: [
      ['one', 'toRoman 1', '"I"'],
      ['four uses subtraction', 'toRoman 4', '"IV"'],
      ['nine', 'toRoman 9', '"IX"'],
      ['forty eight', 'toRoman 48', '"XLVIII"'],
      ['1990', 'toRoman 1990', '"MCMXC"'],
      ['2024', 'toRoman 2024', '"MMXXIV"'],
    ],
  },
  {
    slug: 'allergies', title: 'Allergies', tier: 'Stretch',
    blurb: 'A score is a bitfield. eggs=1, peanuts=2, shellfish=4, strawberries=8, tomatoes=16, chocolate=32, pollen=64, cats=128.',
    stub: `module Solution where

import Data.Bits (testBit)

allergens :: [String]
allergens = ["eggs","peanuts","shellfish","strawberries","tomatoes","chocolate","pollen","cats"]

allergicTo :: String -> Int -> Bool
allergicTo allergen score = error "implement me"

listAllergies :: Int -> [String]
listAllergies score = error "implement me"
`,
    tests: [
      ['not allergic to anything', 'listAllergies 0', '[]'],
      ['allergic to eggs', 'allergicTo "eggs" 1', 'True'],
      ['not allergic to peanuts', 'allergicTo "peanuts" 1', 'False'],
      ['eggs and shellfish', 'listAllergies 5', '["eggs","shellfish"]'],
      ['ignores unknown bits', 'listAllergies 257', '["eggs"]'],
      ['everything', 'length (listAllergies 255)', '8'],
    ],
  },
  {
    slug: 'binary-search', title: 'Binary Search', tier: 'Stretch',
    blurb: 'Find the index of a value in a sorted list, halving the search space each step.',
    stub: `module Solution where

binarySearch :: [Int] -> Int -> Maybe Int
binarySearch xs target = error "implement me"
`,
    tests: [
      ['empty list', 'binarySearch [] 1', 'Nothing'],
      ['single element found', 'binarySearch [6] 6', 'Just 0'],
      ['middle of list', 'binarySearch [1,3,4,6,8,9,11] 6', 'Just 3'],
      ['first element', 'binarySearch [1,3,4,6,8,9,11] 1', 'Just 0'],
      ['last element', 'binarySearch [1,3,4,6,8,9,11] 11', 'Just 6'],
      ['not present', 'binarySearch [1,3,4,6,8,9,11] 7', 'Nothing'],
    ],
  },
];

const DONE_SENTINEL = '##MHS-DONE##';

/** Build the hidden Spec module that imports the learner's Solution and prints results. */
function buildSpec(problem) {
  const cases = problem.tests
    .map(([name, expr, expected], i) =>
      `${i === 0 ? '[' : ','} check ${JSON.stringify(name)} (${expr}) (${expected})`)
    .join('\n    ');

  return `module Spec(main) where
import Solution

check :: (Eq a, Show a) => String -> a -> a -> String
check n got want =
  if got == want then "PASS\\t" ++ n
  else "FAIL\\t" ++ n ++ "\\texpected " ++ show want ++ " but got " ++ show got

main :: IO ()
main = do
  mapM_ putStrLn
    ${cases}
    ]
  putStrLn "${DONE_SENTINEL}"
`;
}
