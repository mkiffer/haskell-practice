// Reference solutions, one per problem slug. These exist solely so verify-problems.js can
// prove that every generated Spec compiles and goes green under MicroHs — they are never
// shipped to the app. Keep them idiomatic but conservative: no Data.Map, no GHC-only syntax.
module.exports = {
  'two-fer': `module Solution where

twoFer :: Maybe String -> String
twoFer Nothing = "One for you, one for me."
twoFer (Just name) = "One for " ++ name ++ ", one for me."
`,

  leap: `module Solution where

isLeap :: Int -> Bool
isLeap y = y \`rem\` 4 == 0 && (y \`rem\` 100 /= 0 || y \`rem\` 400 == 0)
`,

  'reverse-string': `module Solution where

reverseString :: String -> String
reverseString = foldl (flip (:)) []
`,

  'rna-transcription': `module Solution where

toRna :: String -> Maybe String
toRna [] = Just []
toRna (c:cs) =
  case transcribe c of
    Nothing -> Nothing
    Just d  -> case toRna cs of
                 Nothing   -> Nothing
                 Just rest -> Just (d : rest)
  where
    transcribe 'G' = Just 'C'
    transcribe 'C' = Just 'G'
    transcribe 'T' = Just 'A'
    transcribe 'A' = Just 'U'
    transcribe _   = Nothing
`,

  hamming: `module Solution where

distance :: String -> String -> Maybe Int
distance a b
  | length a /= length b = Nothing
  | otherwise = Just (length (filter id (zipWith (/=) a b)))
`,

  isogram: `module Solution where

import Data.Char (toLower, isAlpha)
import Data.List (nub)

isIsogram :: String -> Bool
isIsogram s = length (nub letters) == length letters
  where letters = [toLower c | c <- s, isAlpha c]
`,

  pangram: `module Solution where

import Data.Char (toLower)

isPangram :: String -> Bool
isPangram s = all (\\c -> c \`elem\` lowered) ['a' .. 'z']
  where lowered = map toLower s
`,

  acronym: `module Solution where

import Data.Char (toUpper, isAlpha)

abbreviate :: String -> String
abbreviate phrase = map (toUpper . head) (words (map clean phrase))
  where clean c = if isAlpha c || c == '\\'' then c else ' '
`,

  'scrabble-score': `module Solution where

import Data.Char (toUpper)

scoreWord :: String -> Int
scoreWord = sum . map (value . toUpper)
  where
    value c
      | c \`elem\` "AEIOULNRST" = 1
      | c \`elem\` "DG"         = 2
      | c \`elem\` "BCMP"       = 3
      | c \`elem\` "FHVWY"      = 4
      | c == 'K'              = 5
      | c \`elem\` "JX"         = 8
      | c \`elem\` "QZ"         = 10
      | otherwise             = 0
`,

  'difference-of-squares': `module Solution where

squareOfSum :: Int -> Int
squareOfSum n = s * s where s = sum [1 .. n]

sumOfSquares :: Int -> Int
sumOfSquares n = sum [i * i | i <- [1 .. n]]

differenceOfSquares :: Int -> Int
differenceOfSquares n = squareOfSum n - sumOfSquares n
`,

  'sum-of-multiples': `module Solution where

sumOfMultiples :: [Int] -> Int -> Int
sumOfMultiples factors limit =
  sum [n | n <- [1 .. limit - 1], any (divides n) factors]
  where divides n f = f /= 0 && n \`rem\` f == 0
`,

  anagram: `module Solution where

import Data.Char (toLower)
import Data.List (sort)

anagramsFor :: String -> [String] -> [String]
anagramsFor word = filter isAnagram
  where
    lower = map toLower
    isAnagram c = lower c /= lower word && sort (lower c) == sort (lower word)
`,

  'nucleotide-count': `module Solution where

nucleotideCounts :: String -> Maybe [(Char, Int)]
nucleotideCounts strand
  | all (\`elem\` "ACGT") strand = Just [(n, length (filter (== n) strand)) | n <- "ACGT"]
  | otherwise = Nothing
`,

  'run-length-encoding': `module Solution where

import Data.List (group)

encode :: String -> [(Char, Int)]
encode = map (\\g -> (head g, length g)) . group
`,

  'atbash-cipher': `module Solution where

import Data.Char (toLower, isAlpha, isDigit, ord, chr)

encodeAtbash :: String -> String
encodeAtbash = unwords . chunk 5 . map sub . filter keep . map toLower
  where
    keep c = isAlpha c || isDigit c
    sub c = if isAlpha c then chr (ord 'z' - (ord c - ord 'a')) else c
    chunk _ [] = []
    chunk n xs = take n xs : chunk n (drop n xs)
`,

  luhn: `module Solution where

import Data.Char (isDigit, isSpace, digitToInt)

isValid :: String -> Bool
isValid s =
  length cleaned > 1 && all isDigit cleaned && total \`rem\` 10 == 0
  where
    cleaned = filter (not . isSpace) s
    digits = reverse (map digitToInt (filter isDigit cleaned))
    total = sum (zipWith step [0 :: Int ..] digits)
    step i d
      | odd i = if d * 2 > 9 then d * 2 - 9 else d * 2
      | otherwise = d
`,

  raindrops: `module Solution where

raindrops :: Int -> String
raindrops n = if null sounds then show n else sounds
  where
    sounds = concat [w | (f, w) <- [(3, "Pling"), (5, "Plang"), (7, "Plong")], n \`rem\` f == 0]
`,

  'armstrong-numbers': `module Solution where

import Data.Char (digitToInt)

isArmstrong :: Int -> Bool
isArmstrong n = n == sum (map (^ k) ds)
  where
    ds = map digitToInt (show n)
    k = length ds
`,

  'collatz-conjecture': `module Solution where

collatzSteps :: Int -> Maybe Int
collatzSteps n
  | n <= 0 = Nothing
  | otherwise = Just (go n 0)
  where
    go 1 acc = acc
    go m acc = go (if even m then m \`div\` 2 else 3 * m + 1) (acc + 1)
`,

  sieve: `module Solution where

primes :: [Int]
primes = sieve [2 ..]
  where sieve (p:xs) = p : sieve [x | x <- xs, x \`rem\` p /= 0]
`,

  'pascals-triangle': `module Solution where

rows :: Int -> [[Int]]
rows n = take n (iterate next [1])
  where next r = zipWith (+) (0 : r) (r ++ [0])
`,

  'prime-factors': `module Solution where

primeFactors :: Int -> [Int]
primeFactors = go 2
  where
    go _ 1 = []
    go d n
      | d * d > n = [n]
      | n \`rem\` d == 0 = d : go d (n \`div\` d)
      | otherwise = go (d + 1) n
`,

  'matching-brackets': `module Solution where

isPaired :: String -> Bool
isPaired = go []
  where
    go stack [] = null stack
    go stack (c:cs)
      | c \`elem\` "([{" = go (c : stack) cs
      | c \`elem\` ")]}" =
          case stack of
            [] -> False
            (o:rest) -> matches o c && go rest cs
      | otherwise = go stack cs
    matches '(' ')' = True
    matches '[' ']' = True
    matches '{' '}' = True
    matches _ _ = False
`,

  'roman-numerals': `module Solution where

toRoman :: Int -> String
toRoman n
  | n <= 0 = ""
  | otherwise =
      case [(v, s) | (v, s) <- table, v <= n] of
        ((v, s):_) -> s ++ toRoman (n - v)
        []         -> ""
  where
    table =
      [ (1000, "M"), (900, "CM"), (500, "D"), (400, "CD")
      , (100, "C"), (90, "XC"), (50, "L"), (40, "XL")
      , (10, "X"), (9, "IX"), (5, "V"), (4, "IV"), (1, "I") ]
`,

  allergies: `module Solution where

import Data.Bits (testBit)

allergens :: [String]
allergens = ["eggs","peanuts","shellfish","strawberries","tomatoes","chocolate","pollen","cats"]

allergicTo :: String -> Int -> Bool
allergicTo allergen score =
  case lookup allergen (zip allergens [0 ..]) of
    Nothing -> False
    Just i  -> testBit score i

listAllergies :: Int -> [String]
listAllergies score = [a | (a, i) <- zip allergens [0 ..], testBit score i]
`,

  'binary-search': `module Solution where

binarySearch :: [Int] -> Int -> Maybe Int
binarySearch xs target = go 0 (length xs - 1)
  where
    go lo hi
      | lo > hi = Nothing
      | otherwise =
          let mid = (lo + hi) \`div\` 2
              v = xs !! mid
          in if v == target then Just mid
             else if v < target then go (mid + 1) hi
             else go lo (mid - 1)
`,
};
