// Problems are pure data so the set can grow without touching the runner.
// Each test is [name, OCaml expression, expected OCaml literal]; harness.js turns the pair
// into the single phrase `((expr) = (expected));;` and reads the toplevel's answer.
//
// Constraints worth remembering when adding problems:
//   * Every stub annotates its types. Without the annotation OCaml infers the type from a
//     wrong body, and the mismatch then surfaces inside the hidden test phrase where the
//     learner cannot see it. This is the single most important rule here.
//   * Never compare floats with `=`. Write the test as `abs_float (got -. want) < 1e-9`
//     with expected `true`.
//   * Never compare a Map or a Set with `=` — structural equality on a balanced tree depends
//     on insertion order. Compare `Map.bindings` / `Set.elements` instead.
//   * Never let a tested expression return a function: `=` raises
//     Invalid_argument "compare: functional value".
//   * An int is 32 bits here, not the 63 you get from a native OCaml build: max_int is
//     2147483647 and a larger literal will not even parse. Keep arithmetic well inside it.
//   * Every expression must terminate. A cyclic value makes `=` loop forever and the only
//     backstop is the runner's wall-clock timeout.
//   * Expected values are ordinary literals — "str", 'c', [1; 2], Some x, (a, b), {x = 1}.
//     Anything the toplevel can print, it can compare.
//   * A type the tests mention (a variant, a record) has to be declared in the stub, because
//     the tests are evaluated in the environment the learner's code just built.
// Run `node verify-problems.js` after editing: it checks every problem against a reference
// solution and must be green.

const PROBLEMS = [
  // ---------------------------------------------------------------- warm-up
  {
    slug: 'two-fer', title: 'Two Fer', tier: 'Warm-up',
    blurb: 'Given a name, say "One for X, one for me." With no name, "One for you, one for me."',
    stub: `let two_fer (name : string option) : string =
  failwith "implement me"
`,
    tests: [
      ['no name given', 'two_fer None', '"One for you, one for me."'],
      ['a name given', 'two_fer (Some "Alice")', '"One for Alice, one for me."'],
      ['another name', 'two_fer (Some "Bob")', '"One for Bob, one for me."'],
    ],
  },
  {
    slug: 'leap', title: 'Leap Year', tier: 'Warm-up',
    blurb: 'A year is a leap year if divisible by 4, except centuries, unless divisible by 400.',
    stub: `let is_leap (year : int) : bool =
  failwith "implement me"
`,
    tests: [
      ['year divisible by 4 is a leap year', 'is_leap 1996', 'true'],
      ['year not divisible by 4 is not', 'is_leap 1997', 'false'],
      ['century is not a leap year', 'is_leap 1900', 'false'],
      ['year divisible by 400 is', 'is_leap 2000', 'true'],
      ['2024 is a leap year', 'is_leap 2024', 'true'],
    ],
  },
  {
    slug: 'raindrops', title: 'Raindrops', tier: 'Warm-up',
    blurb: 'Pling for a factor of 3, Plang for 5, Plong for 7. No factors, just the number.',
    stub: `let raindrops (n : int) : string =
  failwith "implement me"
`,
    tests: [
      ['no factors', 'raindrops 34', '"34"'],
      ['factor 3', 'raindrops 9', '"Pling"'],
      ['factor 5', 'raindrops 25', '"Plang"'],
      ['factor 7', 'raindrops 49', '"Plong"'],
      ['3 and 5', 'raindrops 15', '"PlingPlang"'],
      ['3, 5 and 7', 'raindrops 105', '"PlingPlangPlong"'],
      ['1 has no factors', 'raindrops 1', '"1"'],
    ],
  },

  // ------------------------------------------------------------- recursion
  {
    slug: 'reverse-string', title: 'Reverse String', tier: 'Recursion',
    blurb: 'Reverse a string. Build it from a list of characters rather than reaching for a library call.',
    stub: `let reverse_string (s : string) : string =
  failwith "implement me"
`,
    tests: [
      ['reverses a word', 'reverse_string "robot"', '"tobor"'],
      ['reverses a sentence', 'reverse_string "Hello, World!"', '"!dlroW ,olleH"'],
      ['empty string', 'reverse_string ""', '""'],
      ['single character', 'reverse_string "x"', '"x"'],
      ['palindrome is unchanged', 'reverse_string "racecar"', '"racecar"'],
    ],
  },
  {
    slug: 'prime-factors', title: 'Prime Factors', tier: 'Recursion',
    blurb: 'The prime factors of a number, smallest first, repeated as many times as they divide.',
    stub: `let prime_factors (n : int) : int list =
  failwith "implement me"
`,
    tests: [
      ['no factors', 'prime_factors 1', '[]'],
      ['prime number', 'prime_factors 2', '[2]'],
      ['square of a prime', 'prime_factors 9', '[3; 3]'],
      ['cube of a prime', 'prime_factors 8', '[2; 2; 2]'],
      ['product of primes', 'prime_factors 901255', '[5; 17; 23; 461]'],
      ['every prime up to 23', 'prime_factors 223092870', '[2; 3; 5; 7; 11; 13; 17; 19; 23]'],
    ],
  },

  // ------------------------------------------------------ lists & pipelines
  {
    slug: 'rna-transcription', title: 'RNA Transcription', tier: 'Lists & pipelines',
    blurb: 'Transcribe DNA to RNA: G becomes C, C becomes G, T becomes A, A becomes U.',
    stub: `let to_rna (dna : string) : string =
  failwith "implement me"
`,
    tests: [
      ['transcribes guanine', 'to_rna "G"', '"C"'],
      ['transcribes cytosine', 'to_rna "C"', '"G"'],
      ['transcribes thymine', 'to_rna "T"', '"A"'],
      ['transcribes adenine', 'to_rna "A"', '"U"'],
      ['transcribes a strand', 'to_rna "ACGTGGTCTTAA"', '"UGCACCAGAAUU"'],
      ['empty strand', 'to_rna ""', '""'],
    ],
  },
  {
    slug: 'difference-of-squares', title: 'Difference of Squares', tier: 'Lists & pipelines',
    blurb: 'The square of the sum of 1..n, minus the sum of the squares of 1..n.',
    stub: `let square_of_sum (n : int) : int =
  failwith "implement me"

let sum_of_squares (n : int) : int =
  failwith "implement me"

let difference (n : int) : int =
  failwith "implement me"
`,
    tests: [
      ['square of sum of 1..5', 'square_of_sum 5', '225'],
      ['sum of squares of 1..5', 'sum_of_squares 5', '55'],
      ['difference for 5', 'difference 5', '170'],
      ['difference for 10', 'difference 10', '2640'],
      ['difference for 100', 'difference 100', '25164150'],
      ['difference for 1', 'difference 1', '0'],
    ],
  },
  {
    slug: 'pangram', title: 'Pangram', tier: 'Lists & pipelines',
    blurb: 'A pangram uses every letter of the alphabet at least once. Case does not matter.',
    stub: `let is_pangram (sentence : string) : bool =
  failwith "implement me"
`,
    tests: [
      ['empty sentence', 'is_pangram ""', 'false'],
      ['the classic', 'is_pangram "the quick brown fox jumps over the lazy dog"', 'true'],
      ['missing the letter x', 'is_pangram "a quick movement of the enemy will jeopardize five gunboats"', 'false'],
      ['mixed case and punctuation', 'is_pangram "\\"Five quacking Zephyrs jolt my wax bed.\\""', 'true'],
      ['numbers do not count as letters', 'is_pangram "7h3 qu1ck brown fox jumps ov3r 7h3 lazy dog"', 'false'],
    ],
  },

  // ------------------------------------------------------------------ folds
  {
    slug: 'scrabble-score', title: 'Scrabble Score', tier: 'Folds',
    blurb: 'Score a word. AEIOULNRST=1, DG=2, BCMP=3, FHVWY=4, K=5, JX=8, QZ=10.',
    stub: `let letter_value (c : char) : int =
  failwith "implement me"

let score (word : string) : int =
  failwith "implement me"
`,
    tests: [
      ['lowercase letter', 'letter_value \'a\'', '1'],
      ['uppercase letter', 'letter_value \'A\'', '1'],
      ['an expensive letter', 'letter_value \'q\'', '10'],
      ['scores a word', 'score "cabbage"', '14'],
      ['mixed case', 'score "OxyphenButazone"', '41'],
      ['empty word', 'score ""', '0'],
    ],
  },
  {
    slug: 'sum-of-multiples', title: 'Sum of Multiples', tier: 'Folds',
    blurb: 'Sum every number below the limit that is a multiple of at least one of the factors.',
    stub: `let sum_of_multiples (factors : int list) (limit : int) : int =
  failwith "implement me"
`,
    tests: [
      ['multiples of 3 and 5 below 10', 'sum_of_multiples [3; 5] 10', '23'],
      ['no multiples below 1', 'sum_of_multiples [3; 5] 1', '0'],
      ['one factor', 'sum_of_multiples [7] 100', '735'],
      ['overlapping multiples counted once', 'sum_of_multiples [3; 5] 20', '78'],
      ['a factor of one', 'sum_of_multiples [1] 5', '10'],
      ['empty factor list', 'sum_of_multiples [] 20', '0'],
    ],
  },
  {
    slug: 'luhn', title: 'Luhn', tier: 'Folds',
    blurb: 'Validate a number by the Luhn formula. Spaces are allowed; anything else is invalid.',
    stub: `let is_valid (number : string) : bool =
  failwith "implement me"
`,
    tests: [
      ['single digit is invalid', 'is_valid "1"', 'false'],
      ['a single zero is invalid', 'is_valid "0"', 'false'],
      ['a valid number', 'is_valid "059"', 'true'],
      ['a valid Canadian SIN', 'is_valid "055 444 285"', 'true'],
      ['an invalid Canadian SIN', 'is_valid "055 444 286"', 'false'],
      ['letters are invalid', 'is_valid "055a 444 285"', 'false'],
      ['punctuation is invalid', 'is_valid "055-444-285"', 'false'],
      ['more than a single zero is valid', 'is_valid "0000 0"', 'true'],
    ],
  },

  // ----------------------------------------------------------------- option
  {
    slug: 'hamming', title: 'Hamming Distance', tier: 'Option',
    blurb: 'Count the positions where two DNA strands differ. Different lengths have no answer.',
    stub: `let hamming (a : string) (b : string) : int option =
  failwith "implement me"
`,
    tests: [
      ['empty strands', 'hamming "" ""', 'Some 0'],
      ['identical strands', 'hamming "GGACT" "GGACT"', 'Some 0'],
      ['complete distance', 'hamming "AGA" "TCT"', 'Some 3'],
      ['small distance', 'hamming "GGACG" "GGTCG"', 'Some 1'],
      ['different lengths have no answer', 'hamming "AAA" "AA"', 'None'],
      ['first strand longer', 'hamming "AATG" "AAT"', 'None'],
    ],
  },
  {
    slug: 'collatz-conjecture', title: 'Collatz Conjecture', tier: 'Option',
    blurb: 'Halve if even, else triple and add one. How many steps to reach 1? Non-positive input has no answer.',
    stub: `let steps (n : int) : int option =
  failwith "implement me"
`,
    tests: [
      ['one is already there', 'steps 1', 'Some 0'],
      ['sixteen takes four steps', 'steps 16', 'Some 4'],
      ['twelve takes nine steps', 'steps 12', 'Some 9'],
      ['a thousand and seven', 'steps 1000000', 'Some 152'],
      ['zero has no answer', 'steps 0', 'None'],
      ['negative has no answer', 'steps (-15)', 'None'],
    ],
  },
  {
    slug: 'binary-search', title: 'Binary Search', tier: 'Option',
    blurb: 'Find the index of a value in a sorted array, halving the search space each step.',
    stub: `let binary_search (xs : int array) (target : int) : int option =
  failwith "implement me"
`,
    tests: [
      ['empty array', 'binary_search [||] 1', 'None'],
      ['single element found', 'binary_search [|6|] 6', 'Some 0'],
      ['middle of array', 'binary_search [|1; 3; 4; 6; 8; 9; 11|] 6', 'Some 3'],
      ['first element', 'binary_search [|1; 3; 4; 6; 8; 9; 11|] 1', 'Some 0'],
      ['last element', 'binary_search [|1; 3; 4; 6; 8; 9; 11|] 11', 'Some 6'],
      ['not present', 'binary_search [|1; 3; 4; 6; 8; 9; 11|] 7', 'None'],
    ],
  },

  // --------------------------------------------------- variants and records
  {
    slug: 'shapes', title: 'Shapes', tier: 'Variants & records',
    blurb: 'One type with three shapes in it, and one function that handles all three.',
    stub: `type shape =
  | Circle of float
  | Rect of float * float
  | Triangle of float * float

let area (s : shape) : float =
  failwith "implement me"

let describe (s : shape) : string =
  failwith "implement me"
`,
    tests: [
      ['area of a rectangle', 'area (Rect (3.0, 4.0))', '12.0'],
      ['area of a triangle', 'area (Triangle (3.0, 4.0))', '6.0'],
      ['area of a circle', 'abs_float (area (Circle 1.0) -. 3.14159265358979312) < 1e-9', 'true'],
      ['a unit square', 'area (Rect (1.0, 1.0))', '1.0'],
      ['describes a circle', 'describe (Circle 2.0)', '"circle"'],
      ['describes a rectangle', 'describe (Rect (1.0, 2.0))', '"rectangle"'],
      ['describes a triangle', 'describe (Triangle (1.0, 2.0))', '"triangle"'],
    ],
  },
  {
    slug: 'binary-tree', title: 'Binary Search Tree', tier: 'Variants & records',
    blurb: 'A tree that holds itself: insert keeps it ordered, and walking it in order sorts.',
    stub: `type tree =
  | Leaf
  | Node of tree * int * tree

let insert (t : tree) (x : int) : tree =
  failwith "implement me"

let of_list (xs : int list) : tree =
  failwith "implement me"

let to_list (t : tree) : int list =
  failwith "implement me"
`,
    tests: [
      ['insert into a leaf', 'insert Leaf 4', 'Node (Leaf, 4, Leaf)'],
      ['smaller goes left', 'insert (insert Leaf 4) 2', 'Node (Node (Leaf, 2, Leaf), 4, Leaf)'],
      ['larger goes right', 'insert (insert Leaf 4) 6', 'Node (Leaf, 4, Node (Leaf, 6, Leaf))'],
      ['empty tree walks to nothing', 'to_list Leaf', '[]'],
      ['walking in order sorts', 'to_list (of_list [4; 2; 6; 1; 3])', '[1; 2; 3; 4; 6]'],
      ['already sorted input', 'to_list (of_list [1; 2; 3])', '[1; 2; 3]'],
    ],
  },
  {
    slug: 'robot-simulator', title: 'Robot Simulator', tier: 'Variants & records',
    blurb: 'A robot on a grid. R turns right, L turns left, A advances. State is a record.',
    stub: `type direction = North | East | South | West

type robot = { x : int; y : int; dir : direction }

let step (r : robot) (c : char) : robot =
  failwith "implement me"

let run (r : robot) (instructions : string) : robot =
  failwith "implement me"
`,
    tests: [
      ['turning right', 'step { x = 0; y = 0; dir = North } \'R\'', '{ x = 0; y = 0; dir = East }'],
      ['turning left', 'step { x = 0; y = 0; dir = North } \'L\'', '{ x = 0; y = 0; dir = West }'],
      ['turning left wraps around', 'step { x = 0; y = 0; dir = West } \'L\'', '{ x = 0; y = 0; dir = South }'],
      ['advancing north', 'step { x = 0; y = 0; dir = North } \'A\'', '{ x = 0; y = 1; dir = North }'],
      ['advancing west', 'step { x = 0; y = 0; dir = West } \'A\'', '{ x = -1; y = 0; dir = West }'],
      ['no instructions', 'run { x = 3; y = 3; dir = North } ""', '{ x = 3; y = 3; dir = North }'],
      ['a whole route', 'run { x = 7; y = 3; dir = North } "RAALAL"', '{ x = 9; y = 4; dir = West }'],
    ],
  },

  // ------------------------------------------------------- modules & stdlib
  {
    slug: 'word-count', title: 'Word Count', tier: 'Modules & stdlib',
    blurb: 'Count how often each word appears, lowercased, sorted alphabetically.',
    stub: `let word_count (phrase : string) : (string * int) list =
  failwith "implement me"
`,
    tests: [
      ['one word', 'word_count "word"', '[("word", 1)]'],
      ['one of each', 'word_count "one of each"', '[("each", 1); ("of", 1); ("one", 1)]'],
      ['a repeated word', 'word_count "one fish two fish"', '[("fish", 2); ("one", 1); ("two", 1)]'],
      ['case is ignored', 'word_count "Go go GO"', '[("go", 3)]'],
      ['empty phrase', 'word_count ""', '[]'],
      ['multiple spaces', 'word_count "wait  for   it"', '[("for", 1); ("it", 1); ("wait", 1)]'],
    ],
  },
  {
    slug: 'anagram', title: 'Anagram', tier: 'Modules & stdlib',
    blurb: 'Select the anagrams of a target from a list. A word is not its own anagram.',
    stub: `let anagrams (target : string) (candidates : string list) : string list =
  failwith "implement me"
`,
    tests: [
      ['no matches', 'anagrams "diaper" ["hello"; "world"; "zombies"]', '[]'],
      ['detects simple anagram', 'anagrams "ant" ["tan"; "stand"; "at"]', '["tan"]'],
      ['does not include the word itself', 'anagrams "go" ["go"; "Go"; "GO"]', '[]'],
      ['case insensitive', 'anagrams "Orchestra" ["cashregister"; "Carthorse"; "radishes"]', '["Carthorse"]'],
      ['same letters, different counts', 'anagrams "tapper" ["patter"]', '[]'],
      ['several matches', 'anagrams "master" ["stream"; "pigeon"; "maters"]', '["stream"; "maters"]'],
    ],
  },
  {
    slug: 'nucleotide-count', title: 'Nucleotide Count', tier: 'Modules & stdlib',
    blurb: 'Count A, C, G and T in a strand. Anything else makes the strand invalid.',
    stub: `let count (strand : string) : (char * int) list option =
  failwith "implement me"
`,
    tests: [
      ['empty strand', 'count ""', "Some [('A', 0); ('C', 0); ('G', 0); ('T', 0)]"],
      ['one nucleotide', 'count "G"', "Some [('A', 0); ('C', 0); ('G', 1); ('T', 0)]"],
      ['a repeated nucleotide', 'count "GGGGGGG"', "Some [('A', 0); ('C', 0); ('G', 7); ('T', 0)]"],
      ['a real strand', 'count "AGCTTTTCATTCTGACTGCA"', "Some [('A', 4); ('C', 5); ('G', 3); ('T', 8)]"],
      ['an invalid nucleotide', 'count "AGXXACT"', 'None'],
      ['lowercase is invalid', 'count "agct"', 'None'],
    ],
  },
  {
    slug: 'isogram', title: 'Isogram', tier: 'Modules & stdlib',
    blurb: 'An isogram repeats no letter. Spaces and hyphens do not count.',
    stub: `let is_isogram (word : string) : bool =
  failwith "implement me"
`,
    tests: [
      ['empty string', 'is_isogram ""', 'true'],
      ['a simple isogram', 'is_isogram "lumberjacks"', 'true'],
      ['a repeated letter', 'is_isogram "eleven"', 'false'],
      ['case does not matter', 'is_isogram "Alphabet"', 'false'],
      ['hyphens are ignored', 'is_isogram "six-year-old"', 'true'],
      ['spaces are ignored', 'is_isogram "up and down"', 'false'],
    ],
  },

  // ---------------------------------------------------- mutability & arrays
  {
    slug: 'sieve', title: 'Sieve of Eratosthenes', tier: 'Mutability & arrays',
    blurb: 'Primes up to a limit by crossing out multiples in an array. No division anywhere.',
    stub: `let primes (limit : int) : int list =
  failwith "implement me"
`,
    tests: [
      ['no primes under two', 'primes 1', '[]'],
      ['first prime', 'primes 2', '[2]'],
      ['primes up to ten', 'primes 10', '[2; 3; 5; 7]'],
      ['primes up to twenty', 'primes 20', '[2; 3; 5; 7; 11; 13; 17; 19]'],
      ['how many under a thousand', 'List.length (primes 1000)', '168'],
      ['the largest under a thousand', 'List.nth (primes 1000) 167', '997'],
    ],
  },
  {
    slug: 'matching-brackets', title: 'Matching Brackets', tier: 'Mutability & arrays',
    blurb: 'Are the brackets balanced and correctly nested? A list used as a stack is all it takes.',
    stub: `let is_balanced (s : string) : bool =
  failwith "implement me"
`,
    tests: [
      ['empty string', 'is_balanced ""', 'true'],
      ['a matched pair', 'is_balanced "{}"', 'true'],
      ['an unmatched opener', 'is_balanced "{"', 'false'],
      ['nested correctly', 'is_balanced "{[()]}"', 'true'],
      ['crossed pairs', 'is_balanced "{[}]"', 'false'],
      ['a closer with nothing open', 'is_balanced ")"', 'false'],
      ['brackets among other text', 'is_balanced "(a[b]c){d}"', 'true'],
    ],
  },
  {
    slug: 'atbash-cipher', title: 'Atbash Cipher', tier: 'Mutability & arrays',
    blurb: 'Map a to z, b to y, and so on. Encoding groups the output into fives.',
    stub: `let encode_char (c : char) : char =
  failwith "implement me"

let encode (plain : string) : string =
  failwith "implement me"
`,
    tests: [
      ['first letter maps to last', 'encode_char \'a\'', '\'z\''],
      ['last letter maps to first', 'encode_char \'z\'', '\'a\''],
      ['a letter in the middle', 'encode_char \'m\'', '\'n\''],
      ['encodes a word', 'encode "test"', '"gvhg"'],
      ['drops punctuation and lowercases', 'encode "Testing,1 2 3, testing."', '"gvhgr mt123 gvhgr mt"'],
      ['groups into fives', 'encode "The quick brown fox jumps over the lazy dog."', '"gsvjf rxpyi ldmul cqfnk hlevi gsvoz abwlt"'],
    ],
  },

  // --------------------------------------------- sequences & mixed practice
  {
    slug: 'fibonacci', title: 'Fibonacci', tier: 'Sequences & mixed practice',
    blurb: 'Describe the whole sequence once, then take only as much of it as you need.',
    stub: `let fibs : int Seq.t =
  failwith "implement me"

let take (n : int) : int list =
  failwith "implement me"
`,
    tests: [
      ['none of it', 'take 0', '[]'],
      ['the first one', 'take 1', '[0]'],
      ['the first two', 'take 2', '[0; 1]'],
      ['the first ten', 'take 10', '[0; 1; 1; 2; 3; 5; 8; 13; 21; 34]'],
      ['the thirtieth', 'List.nth (take 31) 30', '832040'],
      ['the sequence is reusable', 'take 3 = take 3', 'true'],
    ],
  },
  {
    slug: 'acronym', title: 'Acronym', tier: 'Sequences & mixed practice',
    blurb: 'Turn a phrase into its acronym. Hyphens separate words; apostrophes do not.',
    stub: `let acronym (phrase : string) : string =
  failwith "implement me"
`,
    tests: [
      ['a simple phrase', 'acronym "Portable Network Graphics"', '"PNG"'],
      ['lowercase words', 'acronym "Ruby on Rails"', '"ROR"'],
      ['punctuation between words', 'acronym "First In, First Out"', '"FIFO"'],
      ['hyphens split words', 'acronym "Complementary metal-oxide semiconductor"', '"CMOS"'],
      ['apostrophes do not', 'acronym "Halley\'s Comet"', '"HC"'],
      ['empty phrase', 'acronym ""', '""'],
    ],
  },
  {
    slug: 'armstrong-numbers', title: 'Armstrong Numbers', tier: 'Sequences & mixed practice',
    blurb: 'A number equal to the sum of its own digits, each raised to the number of digits.',
    stub: `let is_armstrong (n : int) : bool =
  failwith "implement me"
`,
    tests: [
      ['single digit', 'is_armstrong 5', 'true'],
      ['two digits are never armstrong', 'is_armstrong 10', 'false'],
      ['three digit number', 'is_armstrong 153', 'true'],
      ['three digit non-armstrong', 'is_armstrong 100', 'false'],
      ['four digit number', 'is_armstrong 9474', 'true'],
      ['seven digit number', 'is_armstrong 9926315', 'true'],
    ],
  },
  {
    slug: 'run-length-encoding', title: 'Run-Length Encoding', tier: 'Sequences & mixed practice',
    blurb: 'Compress runs of a repeated character, and decompress them again.',
    stub: `let encode (s : string) : string =
  failwith "implement me"

let decode (s : string) : string =
  failwith "implement me"
`,
    tests: [
      ['empty string', 'encode ""', '""'],
      ['no runs to compress', 'encode "XYZ"', '"XYZ"'],
      ['a run', 'encode "AABBBCCCC"', '"2A3B4C"'],
      ['a longer run', 'encode "WWWWWWWWWWWWBWWWWWWWWWWWWBBB"', '"12WB12W3B"'],
      ['decodes a run', 'decode "2A3B4C"', '"AABBBCCCC"'],
      ['decodes single characters', 'decode "XYZ"', '"XYZ"'],
      ['round trip', 'decode (encode "aaaaabbbcccc")', '"aaaaabbbcccc"'],
    ],
  },
  {
    slug: 'roman-numerals', title: 'Roman Numerals', tier: 'Sequences & mixed practice',
    blurb: 'Convert a number to Roman numerals by greedily subtracting from a table.',
    stub: `let to_roman (n : int) : string =
  failwith "implement me"
`,
    tests: [
      ['one', 'to_roman 1', '"I"'],
      ['four uses subtraction', 'to_roman 4', '"IV"'],
      ['sixteen', 'to_roman 16', '"XVI"'],
      ['sixty six', 'to_roman 66', '"LXVI"'],
      ['nine hundred', 'to_roman 900', '"CM"'],
      ['a year', 'to_roman 1990', '"MCMXC"'],
      ['another year', 'to_roman 2024', '"MMXXIV"'],
    ],
  },
  {
    slug: 'allergies', title: 'Allergies', tier: 'Sequences & mixed practice',
    blurb: 'A score packs eight allergies into eight bits. Unpack it.',
    stub: `let allergens : string list =
  ["eggs"; "peanuts"; "shellfish"; "strawberries"; "tomatoes"; "chocolate"; "pollen"; "cats"]

let allergic_to (allergen : string) (score : int) : bool =
  failwith "implement me"

let list_allergies (score : int) : string list =
  failwith "implement me"
`,
    tests: [
      ['not allergic to anything', 'list_allergies 0', '[]'],
      ['allergic to eggs', 'allergic_to "eggs" 1', 'true'],
      ['not allergic to peanuts', 'allergic_to "peanuts" 1', 'false'],
      ['eggs and shellfish', 'list_allergies 5', '["eggs"; "shellfish"]'],
      ['ignores unknown bits', 'list_allergies 257', '["eggs"]'],
      ['everything', 'List.length (list_allergies 255)', '8'],
      ['an unknown allergen', 'allergic_to "dust" 255', 'false'],
    ],
  },
];

if (typeof module !== 'undefined' && module.exports) module.exports = { PROBLEMS };
