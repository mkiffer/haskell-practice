// Worked solutions, one per problem slug. Used only by verify-problems.js — this file is
// never served to the app, and it is not in web/.
//
// SPOILER WARNING: everything below is an answer.
//
// These are deliberately written the way the matching lesson teaches, not the shortest way.
// A reference that reaches past the lesson it belongs to proves the tests pass and teaches
// nothing about whether the lesson is enough to solve the problem.

module.exports = {

  'two-fer': `
let two_fer (name : string option) : string =
  match name with
  | None -> "One for you, one for me."
  | Some n -> "One for " ^ n ^ ", one for me."
`,

  leap: `
let is_leap (year : int) : bool =
  year mod 4 = 0 && (year mod 100 <> 0 || year mod 400 = 0)
`,

  raindrops: `
let raindrops (n : int) : string =
  let part d s = if n mod d = 0 then s else "" in
  let sounds = part 3 "Pling" ^ part 5 "Plang" ^ part 7 "Plong" in
  if sounds = "" then string_of_int n else sounds
`,

  'reverse-string': `
let reverse_string (s : string) : string =
  String.fold_left (fun acc c -> String.make 1 c ^ acc) "" s
`,

  'prime-factors': `
let prime_factors (n : int) : int list =
  let rec go n d acc =
    if n = 1 then List.rev acc
    else if d * d > n then List.rev (n :: acc)
    else if n mod d = 0 then go (n / d) d (d :: acc)
    else go n (d + 1) acc
  in
  if n < 2 then [] else go n 2 []
`,

  'rna-transcription': `
let to_rna (dna : string) : string =
  String.map
    (function 'G' -> 'C' | 'C' -> 'G' | 'T' -> 'A' | 'A' -> 'U' | c -> c)
    dna
`,

  'difference-of-squares': `
let square_of_sum (n : int) : int =
  let total = List.init n (fun i -> i + 1) |> List.fold_left ( + ) 0 in
  total * total

let sum_of_squares (n : int) : int =
  List.init n (fun i -> (i + 1) * (i + 1)) |> List.fold_left ( + ) 0

let difference (n : int) : int =
  square_of_sum n - sum_of_squares n
`,

  pangram: `
let is_pangram (sentence : string) : bool =
  let lower = String.lowercase_ascii sentence in
  List.init 26 (fun i -> Char.chr (Char.code 'a' + i))
  |> List.for_all (fun c -> String.contains lower c)
`,

  'scrabble-score': `
let letter_value (c : char) : int =
  match Char.uppercase_ascii c with
  | 'A' | 'E' | 'I' | 'O' | 'U' | 'L' | 'N' | 'R' | 'S' | 'T' -> 1
  | 'D' | 'G' -> 2
  | 'B' | 'C' | 'M' | 'P' -> 3
  | 'F' | 'H' | 'V' | 'W' | 'Y' -> 4
  | 'K' -> 5
  | 'J' | 'X' -> 8
  | 'Q' | 'Z' -> 10
  | _ -> 0

let score (word : string) : int =
  String.fold_left (fun acc c -> acc + letter_value c) 0 word
`,

  'sum-of-multiples': `
let sum_of_multiples (factors : int list) (limit : int) : int =
  let is_multiple n = List.exists (fun f -> f <> 0 && n mod f = 0) factors in
  List.init limit (fun i -> i)
  |> List.filter is_multiple
  |> List.fold_left ( + ) 0
`,

  luhn: `
let is_valid (number : string) : bool =
  let kept =
    String.to_seq number |> Seq.filter (fun c -> c <> ' ') |> List.of_seq
  in
  let is_digit c = c >= '0' && c <= '9' in
  if List.length kept < 2 || not (List.for_all is_digit kept) then false
  else
    let contribution i c =
      let d = Char.code c - Char.code '0' in
      if i mod 2 = 1 then (if d * 2 > 9 then (d * 2) - 9 else d * 2) else d
    in
    let total =
      List.rev kept
      |> List.mapi contribution
      |> List.fold_left ( + ) 0
    in
    total mod 10 = 0
`,

  hamming: `
let hamming (a : string) (b : string) : int option =
  if String.length a <> String.length b then None
  else begin
    let differences = ref 0 in
    String.iteri (fun i c -> if c <> b.[i] then incr differences) a;
    Some !differences
  end
`,

  'collatz-conjecture': `
let steps (n : int) : int option =
  let rec go n taken =
    if n = 1 then taken
    else go (if n mod 2 = 0 then n / 2 else (3 * n) + 1) (taken + 1)
  in
  if n < 1 then None else Some (go n 0)
`,

  'binary-search': `
let binary_search (xs : int array) (target : int) : int option =
  let rec go lo hi =
    if lo > hi then None
    else
      let mid = (lo + hi) / 2 in
      if xs.(mid) = target then Some mid
      else if xs.(mid) < target then go (mid + 1) hi
      else go lo (mid - 1)
  in
  go 0 (Array.length xs - 1)
`,

  shapes: `
type shape =
  | Circle of float
  | Rect of float * float
  | Triangle of float * float

let area (s : shape) : float =
  match s with
  | Circle r -> Float.pi *. r *. r
  | Rect (w, h) -> w *. h
  | Triangle (b, h) -> 0.5 *. b *. h

let describe (s : shape) : string =
  match s with
  | Circle _ -> "circle"
  | Rect _ -> "rectangle"
  | Triangle _ -> "triangle"
`,

  'binary-tree': `
type tree =
  | Leaf
  | Node of tree * int * tree

let rec insert (t : tree) (x : int) : tree =
  match t with
  | Leaf -> Node (Leaf, x, Leaf)
  | Node (l, v, r) -> if x < v then Node (insert l x, v, r) else Node (l, v, insert r x)

let of_list (xs : int list) : tree =
  List.fold_left insert Leaf xs

let rec to_list (t : tree) : int list =
  match t with
  | Leaf -> []
  | Node (l, v, r) -> to_list l @ (v :: to_list r)
`,

  'robot-simulator': `
type direction = North | East | South | West

type robot = { x : int; y : int; dir : direction }

let right = function North -> East | East -> South | South -> West | West -> North
let left = function North -> West | West -> South | South -> East | East -> North

let step (r : robot) (c : char) : robot =
  match c with
  | 'R' -> { r with dir = right r.dir }
  | 'L' -> { r with dir = left r.dir }
  | 'A' ->
      (match r.dir with
       | North -> { r with y = r.y + 1 }
       | South -> { r with y = r.y - 1 }
       | East -> { r with x = r.x + 1 }
       | West -> { r with x = r.x - 1 })
  | _ -> r

let run (r : robot) (instructions : string) : robot =
  String.fold_left step r instructions
`,

  'word-count': `
let word_count (phrase : string) : (string * int) list =
  let words =
    String.lowercase_ascii phrase
    |> String.split_on_char ' '
    |> List.filter (fun w -> w <> "")
  in
  let counts =
    List.fold_left
      (fun m w -> Hashtbl.replace m w (1 + Option.value (Hashtbl.find_opt m w) ~default:0); m)
      (Hashtbl.create 16) words
  in
  Hashtbl.fold (fun word n acc -> (word, n) :: acc) counts []
  |> List.sort compare
`,

  anagram: `
let anagram_key (s : string) : char list =
  String.lowercase_ascii s |> String.to_seq |> List.of_seq |> List.sort compare

let anagrams (target : string) (candidates : string list) : string list =
  let lowered = String.lowercase_ascii target in
  let key = anagram_key target in
  List.filter
    (fun c -> String.lowercase_ascii c <> lowered && anagram_key c = key)
    candidates
`,

  'nucleotide-count': `
let count (strand : string) : (char * int) list option =
  let tallies = [ ('A', ref 0); ('C', ref 0); ('G', ref 0); ('T', ref 0) ] in
  let valid = ref true in
  String.iter
    (fun c ->
      match List.assoc_opt c tallies with
      | Some n -> incr n
      | None -> valid := false)
    strand;
  if !valid then Some (List.map (fun (c, n) -> (c, !n)) tallies) else None
`,

  isogram: `
let is_isogram (word : string) : bool =
  let letters =
    String.lowercase_ascii word
    |> String.to_seq
    |> Seq.filter (fun c -> c >= 'a' && c <= 'z')
    |> List.of_seq
  in
  List.length (List.sort_uniq compare letters) = List.length letters
`,

  sieve: `
let primes (limit : int) : int list =
  if limit < 2 then []
  else begin
    let composite = Array.make (limit + 1) false in
    for i = 2 to limit do
      if not composite.(i) && i * i <= limit then begin
        let j = ref (i * i) in
        while !j <= limit do
          composite.(!j) <- true;
          j := !j + i
        done
      end
    done;
    List.init (limit - 1) (fun i -> i + 2)
    |> List.filter (fun i -> not composite.(i))
  end
`,

  'matching-brackets': `
let is_balanced (s : string) : bool =
  let rec go stack i =
    if i >= String.length s then stack = []
    else
      match s.[i] with
      | '(' | '[' | '{' -> go (s.[i] :: stack) (i + 1)
      | ')' -> (match stack with '(' :: rest -> go rest (i + 1) | _ -> false)
      | ']' -> (match stack with '[' :: rest -> go rest (i + 1) | _ -> false)
      | '}' -> (match stack with '{' :: rest -> go rest (i + 1) | _ -> false)
      | _ -> go stack (i + 1)
  in
  go [] 0
`,

  'atbash-cipher': `
let encode_char (c : char) : char =
  if c >= 'a' && c <= 'z' then Char.chr (Char.code 'z' - (Char.code c - Char.code 'a'))
  else c

let encode (plain : string) : string =
  let kept =
    String.lowercase_ascii plain
    |> String.to_seq
    |> Seq.filter (fun c -> (c >= 'a' && c <= 'z') || (c >= '0' && c <= '9'))
    |> Seq.map encode_char
    |> List.of_seq
  in
  let buf = Buffer.create (String.length plain) in
  List.iteri
    (fun i c ->
      if i > 0 && i mod 5 = 0 then Buffer.add_char buf ' ';
      Buffer.add_char buf c)
    kept;
  Buffer.contents buf
`,

  fibonacci: `
let fibs : int Seq.t =
  let rec from a b () = Seq.Cons (a, from b (a + b)) in
  from 0 1

let take (n : int) : int list =
  fibs |> Seq.take n |> List.of_seq
`,

  acronym: `
let acronym (phrase : string) : string =
  let is_letter c = (c >= 'a' && c <= 'z') || (c >= 'A' && c <= 'Z') || c = '\\'' in
  let buf = Buffer.create 8 in
  let at_start = ref true in
  String.iter
    (fun c ->
      if not (is_letter c) then at_start := true
      else begin
        if !at_start then Buffer.add_char buf (Char.uppercase_ascii c);
        at_start := false
      end)
    phrase;
  Buffer.contents buf
`,

  'armstrong-numbers': `
let is_armstrong (n : int) : bool =
  let digits =
    string_of_int n
    |> String.to_seq
    |> Seq.map (fun c -> Char.code c - Char.code '0')
    |> List.of_seq
  in
  let width = List.length digits in
  let rec power b e = if e = 0 then 1 else b * power b (e - 1) in
  List.fold_left (fun acc d -> acc + power d width) 0 digits = n
`,

  'run-length-encoding': `
let encode (s : string) : string =
  let buf = Buffer.create (String.length s) in
  let n = String.length s in
  let i = ref 0 in
  while !i < n do
    let c = s.[!i] in
    let j = ref !i in
    while !j < n && s.[!j] = c do incr j done;
    let run = !j - !i in
    if run > 1 then Buffer.add_string buf (string_of_int run);
    Buffer.add_char buf c;
    i := !j
  done;
  Buffer.contents buf

let decode (s : string) : string =
  let buf = Buffer.create (String.length s) in
  let digits = Buffer.create 4 in
  String.iter
    (fun c ->
      if c >= '0' && c <= '9' then Buffer.add_char digits c
      else begin
        let run =
          if Buffer.length digits = 0 then 1 else int_of_string (Buffer.contents digits)
        in
        Buffer.add_string buf (String.make run c);
        Buffer.clear digits
      end)
    s;
  Buffer.contents buf
`,

  'roman-numerals': `
let to_roman (n : int) : string =
  let table =
    [ (1000, "M"); (900, "CM"); (500, "D"); (400, "CD"); (100, "C"); (90, "XC");
      (50, "L"); (40, "XL"); (10, "X"); (9, "IX"); (5, "V"); (4, "IV"); (1, "I") ]
  in
  let rec go n table =
    match table with
    | [] -> ""
    | (value, letters) :: rest ->
        if n >= value then letters ^ go (n - value) table else go n rest
  in
  go n table
`,

  allergies: `
let allergens : string list =
  ["eggs"; "peanuts"; "shellfish"; "strawberries"; "tomatoes"; "chocolate"; "pollen"; "cats"]

let index_of (allergen : string) : int option =
  let rec go i = function
    | [] -> None
    | a :: rest -> if a = allergen then Some i else go (i + 1) rest
  in
  go 0 allergens

let allergic_to (allergen : string) (score : int) : bool =
  match index_of allergen with
  | None -> false
  | Some i -> score land (1 lsl i) <> 0

let list_allergies (score : int) : string list =
  List.filteri (fun i _ -> score land (1 lsl i) <> 0) allergens
`,
};
