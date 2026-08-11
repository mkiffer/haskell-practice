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
//   { tip:    '...' }  a callout, typically an OCaml gotcha
//   { code:   '...' }  an inline fragment: a signature or an expression sketch. NOT evaluated,
//                      because these are usually not standalone-valid. Keep trivial.
//   { sample: '...' }  a run of top-level phrases. verify-lessons.js evaluates it in the real
//                      toplevel, so a sample is proven to compile on-device. Unlike the Haskell
//                      version there is no module header to wrap it in and no `main` to add,
//                      so a reported line number is the line the author wrote.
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
  // Prose only, no exercises: this is orientation for someone arriving from the Haskell path, and
  // there is nothing here to practise that the lessons after it do not cover properly. renderPath
  // special-cases a lesson with no exercises so the card does not report itself finished.
  {
    id: 'intro',
    title: 'Coming to OCaml from Haskell',
    blurb: 'What carries over, what is a false friend, and why there is no where.',
    steps: [
      { kind: 'read', blocks: [
        { p: 'If you have worked through the Haskell path, most of what you built there transfers directly. OCaml is the same family of ideas with a different surface, and the parts that differ mostly differ because the language made a different decision, not because its authors preferred a different style. This page is about telling those two apart.' },

        { h: 'What carries over' },
        { p: 'Functions are curried, application is juxtaposition rather than brackets, and partial application works exactly as you expect. Pattern matching is the primary way to take a value apart, and the compiler still tells you which case you forgot. You still declare your own types and get a warning when you fail to handle one of their shapes. Values are immutable unless you go out of your way. Inference is strong enough that annotations are optional.' },
        { p: 'The vocabulary survives too: map, filter and fold are the same three functions doing the same three jobs, and reaching for a fold instead of hand-written recursion is the same instinct here.' },
        { sample: `let double (xs : int list) : int list =
  List.map (fun x -> x * 2) xs
` },

        { h: 'What does not' },
        { p: 'Four differences do real damage if you carry the Haskell assumption across.' },
        { p: 'OCaml is strict. An expression is evaluated when control reaches it, not when someone needs its value. There are no infinite lists lying around waiting to be truncated; when you want one you ask for it explicitly with Seq, which is the last lesson in this path.' },
        { p: 'There are no typeclasses. Nothing dispatches on a type, which is why the standard library is a collection of modules and why you write List.map and Option.map rather than one overloaded map or fmap. The module is the unit of reuse here, and that is a whole lesson of its own later.' },
        { p: 'Mutation is available, and in a few places it is the idiomatic answer rather than a defeat. Arrays, mutable record fields and exceptions are ordinary tools, not an escape hatch behind a monad.' },
        { p: 'Nothing converts implicitly. There is no show, no numeric literal that is polymorphic in its type, and no arithmetic operator that works on more than one of them: + is integers only and +. is floats only.' },
        { sample: `let whole = 2 + 3
let fraction = 2.0 +. 3.0
let converted = float_of_int 2 +. 3.0
` },
        { tip: 'Names are snake_case, not camelCase — string_of_int, fold_left, is_empty. The standard library is consistent about it and so are the exercises here.' },
      ]},

      { kind: 'read', blocks: [
        { p: 'The differences worth memorising are not the ones that produce an error. They are the handful where a Haskell habit gives you something that compiles cleanly and means something else.' },

        { h: 'A translation table' },
        { figure: `  Haskell           OCaml
  ----------------  --------------------
  x :: Int          x : int
  x : xs            x :: xs
  [1, 2, 3]         [1; 2; 3]
  xs ++ ys          xs @ ys
  s ++ t            s ^ t
  show n            string_of_int n
  f $ x             x |> f
  x == y            x = y
  x /= y            x <> y
  fmap f            List.map / Option.map` },

        { h: 'The two that bite' },
        { p: 'The first line and the second are the same two symbols with their jobs swapped. In Haskell :: means "has type" and : builds a list; in OCaml : means "has type" and :: builds a list. Reading OCaml, a double colon is always cons.' },
        { p: 'The list separator is a semicolon because the comma is already taken: in OCaml a comma builds a tuple. So the Haskell-looking list is not a syntax error, it is a one-element list whose single element is a triple.' },
        { code: `[1, 2, 3]   (* one element: the triple 1, 2, 3 *)
[1; 2; 3]   (* three elements *)
` },
        { p: 'Both have a type, both compile, and only one of them is what you meant. If a list function complains about a tuple it cannot explain, this is almost always why.' },
        { tip: 'To pass an operator as a function, write it with spaces inside the brackets: ( + ), ( * ). The spaces are not decoration — (* opens a comment in OCaml, so (*) is the start of one and swallows the rest of your line.' },

        { h: 'Pipelines instead of composition' },
        { p: 'The last row is a habit rather than a symbol. Haskell reads right to left through $ and ., building a function out of functions. OCaml has |> which sends a value into a function, so a chain reads in the order it happens, and that is the ordinary way to write one.' },
        { sample: `let evens_doubled (xs : int list) : int list =
  xs |> List.filter (fun x -> x mod 2 = 0) |> List.map (fun x -> x * 2)
` },
      ]},

      { kind: 'read', blocks: [
        { p: 'One difference deserves its own page, because it is the one you will feel on every function you write: OCaml names a sub-expression with let ... in, and there is no where.' },

        { h: 'It is not a choice between two' },
        { p: 'This is worth being blunt about, because it looks like a style question and is not one. OCaml has no where construct at all. It is not that let ... in is considered better practice — it is that there is no alternative to compare it against. If you prefer where, that preference simply has nowhere to land here, and no amount of idiomatic OCaml will give it back to you.' },
        { p: 'What is worth learning is the two ways the substitute genuinely behaves differently, because those do change how you write the code.' },

        { h: 'Definitions come before their use' },
        { p: 'where lets you state the headline equation first and push the details underneath it, so a definition reads top-down: here is the answer, and here is what the pieces mean. let ... in requires each name to exist before it is mentioned, so a definition reads the other way up: here are the pieces, and here is the answer.' },
        { figure: `  where              let ... in
  -----------------  -----------------
  1  the answer      1  the pieces
  2  the pieces      2  the answer` },
        { p: 'That is the real cost of losing where, and it is a presentational one. The practical response is to keep chains short — two or three bindings before the expression that uses them. Past that the function has stopped leading with its point, and the fix is to lift the helper to the top level where it gets a name and a signature of its own.' },
        { p: 'A local binding can take arguments, which makes it the closest thing to a where helper: let part d s = ... in ... defines a function visible only inside the enclosing one. That is usually nicer than pushing a single-use helper out to the top of the file.' },
        { tip: 'A second let of the same name shadows the first rather than clashing with it, and stepping a value through several named stages that way is normal OCaml. A where block cannot do that — its bindings are one mutually visible group, so two of the same name is an error.' },

        { h: 'where is lazy, let is not' },
        { p: 'This is the difference that changes what the code does. A where binding is only evaluated if something forces it, so a binding that would fail on some inputs is harmless as long as the branch that uses it is not taken. In Haskell this is safe:' },
        { code: `average xs
  | null xs   = 0
  | otherwise = avg
  where avg = sum xs \`div\` length xs
` },
        { p: 'avg is never forced when the list is empty, so the division never happens. Translated binding for binding into OCaml it stops being safe, because the let runs when control reaches it and nothing is waiting to see whether the answer is wanted:' },
        { code: `let average (xs : int list) : int =
  let avg = List.fold_left ( + ) 0 xs / List.length xs in
  if xs = [] then 0 else avg
` },
        { p: 'That raises Division_by_zero on the empty list. Every guard has to be crossed before the binding is written, which in practice means the binding moves inside the branch that needs it — and a match is the natural place to put it.' },
        { sample: `let average (xs : int list) : int =
  match xs with
  | [] -> 0
  | _ -> List.fold_left ( + ) 0 xs / List.length xs
` },
        { p: 'So a where block does not translate one binding at a time. Read it first for which branches actually need which bindings, then place each one where it belongs.' },

        { h: 'A definition cannot see its own name' },
        { p: 'The last one is small but produces a confusing message. Haskell definitions are recursive by default; an OCaml let is not, and referring to the name you are in the middle of defining needs let rec. Leave it out and the compiler says "Unbound value", which reads like a typo rather than the one missing word it is. The next lesson uses rec on every function, so it will become automatic quickly.' },
      ]},
    ],
  },

  {
    id: 'shape',
    title: 'The shape of a function',
    blurb: 'let, type annotations, match, guards, and naming a piece of a definition.',
    steps: [
      { kind: 'read', blocks: [
        { h: 'Introducing a function with let' },
        { p: 'An OCaml function is introduced by let, and its arguments are written after the name with no brackets and no commas. Application is just juxtaposition, which is why the parentheses you do see are almost always about grouping rather than calling.' },
        { code: 'let two_fer (name : string option) : string = ...' },

        { h: 'Why annotate when inference works' },
        { p: 'The annotations are optional — OCaml would infer both types perfectly well — but write them anyway, at least here. An annotated function that you implement wrongly produces an error inside your own code, pointing at your line. An unannotated one silently takes whatever type your body implies, and the complaint surfaces later, somewhere you cannot see.' },

        { h: 'One branch per case' },
        { p: 'That signature also tells you the shape of the work before you write any of it: the input may or may not be there, and the output always is. You take the input apart with match, one branch per case.' },
        { sample: `let greet (name : string option) : string =
  match name with
  | None -> "Hello, stranger."
  | Some n -> "Hello, " ^ n ^ "."
` },
        { p: 'Two branches, one per constructor of option. No if, no null check, and if you leave a case out the compiler warns you about exactly the one you forgot. Note ^ for joining strings: + is arithmetic on ints and nothing else.' },
      ]},

      { kind: 'read', blocks: [
        { h: 'Splitting on a condition' },
        { p: 'match splits on the shape of a value. When you need to split on a condition instead, you can either use if — which is an expression, so both branches must have the same type — or attach a when guard to a pattern.' },
        { sample: `let classify (n : int) : string =
  match n with
  | n when n < 0 -> "negative"
  | 0 -> "zero"
  | n when n < 10 -> "small"
  | _ -> "large"
` },
        { p: 'Branches are tried top to bottom and the first match wins, which is why the small case does not have to say "and not negative". The final _ matches anything and is what makes this exhaustive.' },
        { h: 'Naming part of a definition' },
        { p: 'The third piece is let ... in, which names a sub-expression without lifting it to the top level. It is scoped to the expression after in and can see the enclosing function’s arguments, so it is the natural home for the messy part of a definition.' },
        { sample: `let describe_year (y : int) : string =
  let leap = y mod 4 = 0 && (y mod 100 <> 0 || y mod 400 = 0) in
  if leap then string_of_int y ^ " is a leap year"
  else string_of_int y ^ " is not a leap year"
` },
        { p: 'leap is visible to both branches and invisible outside describe_year. A local definition can take arguments too — let part d s = ... in ... — and that is usually nicer than lifting a one-use helper to the top of the file.' },
        { tip: 'Equality is = and inequality is <>. In OCaml == is physical identity — whether two values are the same object in memory — and it is almost never what you want. Reach for = and forget == exists.' },
      ]},

      { kind: 'exercise', slug: 'two-fer' },
      { kind: 'exercise', slug: 'leap' },
      { kind: 'exercise', slug: 'raindrops', aside: [
        { p: 'Pattern: build the answer by concatenation, then check whether anything was built. A helper that returns either a word or the empty string lets you write the three cases as one expression instead of eight branches.' },
        { p: 'string_of_int turns the number into the fallback. There is no automatic conversion anywhere in OCaml — you always say which way you are going.' },
      ]},
    ],
  },

  {
    id: 'recursion',
    title: 'Recursion over lists',
    blurb: 'Base case, cons case, and carrying the answer in an argument.',
    steps: [
      { kind: 'read', blocks: [
        { h: 'Empty, or one element in front of the rest' },
        { p: 'A list is either empty or one element in front of another list. That sentence is the whole data type, and it is also the shape of every function that consumes one: a branch for [], a branch for x :: rest.' },
        { sample: `let rec sum (xs : int list) : int =
  match xs with
  | [] -> 0
  | x :: rest -> x + sum rest
` },
        { p: 'Note the rec. Unlike most languages OCaml requires you to say that a definition refers to itself; a plain let cannot see its own name. Forgetting it produces "Unbound value", which is a confusing message for what is a one-word fix.' },
        { h: 'What the recursion costs' },
        { figure: `  sum [3; 1; 4]

  3 + sum [1; 4]
  3 + (1 + sum [4])
  3 + (1 + (4 + sum []))
  3 + (1 + (4 + 0))
  8` },
        { p: 'Every call waits for the one inside it before it can add. That stack of pending additions is real memory, and on a long enough list it runs out.' },
      ]},

      { kind: 'read', blocks: [
        { h: 'Carrying the answer in an argument' },
        { p: 'The alternative is to carry the answer downward in an extra argument instead of building it up on the way back. Nothing is left pending, so the recursive call is the last thing the function does — and OCaml compiles that into a loop.' },
        { sample: `let sum (xs : int list) : int =
  let rec go acc xs =
    match xs with
    | [] -> acc
    | x :: rest -> go (acc + x) rest
  in
  go 0 xs
` },
        { p: 'The accumulator starts at the answer for the empty list and absorbs one element per step. Hiding go inside sum keeps the extra argument out of the signature, which is why the caller still sees a plain int list -> int.' },
        { tip: 'An accumulator built with :: comes out backwards, because each new element goes on the front. Finish with List.rev. That is the idiomatic shape, not a workaround — prepending and reversing once is cheaper than appending as you go.' },
        { h: 'Recursing over a string' },
        { p: 'Strings are not lists of characters in OCaml, but they index like an array: s.[i] is a char, and String.length s is its size. Recursion over a string is usually recursion over an index rather than over a structure.' },
        { sample: `let count_spaces (s : string) : int =
  let rec go i acc =
    if i >= String.length s then acc
    else go (i + 1) (if s.[i] = ' ' then acc + 1 else acc)
  in
  go 0 0
` },
      ]},

      { kind: 'exercise', slug: 'reverse-string', aside: [
        { p: 'String.fold_left walks a string left to right with an accumulator, so you never write the index arithmetic. Building the result by putting each new character in front of what you have is what reverses it.' },
        { p: 'String.make 1 c turns a char into a one-character string. char and string are different types and nothing converts between them implicitly.' },
      ]},
      { kind: 'exercise', slug: 'prime-factors', aside: [
        { p: 'Pattern: recurse on two things at once — the number left to factor and the divisor you are trying. Divide and keep the divisor when it goes in evenly; step the divisor when it does not.' },
        { figure: `  60  d=2  ->  30   emit 2
  30  d=2  ->  15   emit 2
  15  d=2      d=3
  15  d=3  ->   5   emit 3
   5  d*d > 5, so 5 is prime` },
        { p: 'The d * d > n test is what keeps this fast: once the divisor squared passes what is left, the remainder cannot be composite, so it is the last factor.' },
      ]},
    ],
  },

  {
    id: 'lists',
    title: 'Lists and pipelines',
    blurb: 'List.map, List.filter, and the |> operator that makes them read in order.',
    steps: [
      { kind: 'read', blocks: [
        { h: 'map and filter' },
        { p: 'Most recursion over a list is one of two shapes: change every element, or keep some of them. Both have a name, and using the name says which one you meant far better than the recursion does.' },
        { sample: `let doubled = List.map (fun x -> x * 2) [1; 2; 3]
let evens = List.filter (fun x -> x mod 2 = 0) [1; 2; 3; 4]
` },
        { p: 'fun x -> ... is an anonymous function. It is the same thing let names, written inline.' },
        { h: 'Reading a chain in the order it runs' },
        { p: 'Nesting these gets unreadable quickly, because the first thing that happens is buried deepest. The |> operator fixes the order: x |> f is f x, so a chain reads in the order it runs.' },
        { sample: `let evens_doubled (xs : int list) : int list =
  xs
  |> List.filter (fun x -> x mod 2 = 0)
  |> List.map (fun x -> x * 2)
` },
        { p: 'Read that as a sentence: take the list, keep the evens, double them. The version without |> says the same thing inside out.' },
        { tip: 'Coming from Haskell: |> is not $ and it is not composition. $ and . both assemble right to left, so a Haskell chain describes a function; |> pushes a value left to right, so an OCaml chain describes a journey. Point-free style is possible here but not idiomatic — reach for the pipeline instead.' },
      ]},

      { kind: 'read', blocks: [
        { h: 'The rest of the List module' },
        { p: 'The rest of the List module is mostly more of the same. These are the ones worth knowing before you need them.' },
        { sample: `let has_big = List.exists (fun x -> x > 10) [1; 20; 3]
let all_small = List.for_all (fun x -> x < 10) [1; 2; 3]
let first_ten = List.init 10 (fun i -> i)
let paired = List.mapi (fun i x -> (i, x)) ["a"; "b"]
` },
        { p: 'List.init n f builds a list from its indices, which is how you write "the numbers 1 to n" without a loop. List.mapi is List.map with the position passed alongside — useful whenever a rule depends on where an element sits rather than what it is.' },
        { tip: 'List.nth and List.hd exist but raise on a bad index or an empty list. Prefer List.nth_opt and List.hd_opt, which hand you an option and make you say what happens when there is nothing there.' },
        { h: 'From strings to lists and back' },
        { p: 'Strings convert to and from lists of characters through sequences, which is the usual way to bring the List toolkit to bear on text.' },
        { sample: `let letters (s : string) : char list =
  s |> String.to_seq |> List.of_seq

let of_letters (cs : char list) : string =
  cs |> List.to_seq |> String.of_seq
` },
      ]},

      { kind: 'exercise', slug: 'rna-transcription', aside: [
        { p: 'String.map applies a function to every character and gives you a string back, so this one never needs to become a list at all.' },
        { p: 'A bare function can be a match: `function \'G\' -> \'C\' | ...` is shorthand for `fun c -> match c with ...`.' },
      ]},
      { kind: 'exercise', slug: 'difference-of-squares' },
      { kind: 'exercise', slug: 'pangram', aside: [
        { p: 'Pattern: instead of asking what letters the sentence has, ask whether the sentence has each letter. List.for_all over the 26 letters says exactly that, and String.contains answers each question.' },
      ]},
    ],
  },

  {
    id: 'folds',
    title: 'Folds',
    blurb: 'Collapsing a list to a single value — the one abstraction to internalise.',
    steps: [
      { kind: 'read', blocks: [
        { h: 'The accumulator recursion, named' },
        { p: 'The accumulator recursion from lesson 2 is so common that it has a name. List.fold_left takes the step function, the starting accumulator, and the list, and does the walking for you.' },
        { code: 'List.fold_left : (\'a -> \'b -> \'a) -> \'a -> \'b list -> \'a' },
        { p: 'The step function receives the accumulator first and the element second, and returns the new accumulator. That is the whole idea; everything else is choosing what the accumulator is.' },
        { sample: `let total = List.fold_left ( + ) 0 [3; 1; 4]

let longest =
  List.fold_left
    (fun best word -> if String.length word > String.length best then word else best)
    ""
    ["hi"; "there"; "you"]
` },
        { h: 'One step at a time' },
        { figure: `  fold_left f 0 [3; 1; 4]

  acc = 0
  acc = f 0 3   ->  3
  acc = f 3 1   ->  4
  acc = f 4 4   ->  8` },
        { p: 'Note ( + ) in parentheses: that is how you refer to an operator as an ordinary function. Any operator works this way.' },
      ]},

      { kind: 'read', blocks: [
        { h: 'Folding from the other end' },
        { p: 'There is also List.fold_right, which walks from the right and takes its arguments the other way round — element first, accumulator second. Use it when the operation you are folding with is naturally right-leaning, most often building a list.' },
        { sample: `let keep_evens (xs : int list) : int list =
  List.fold_right (fun x acc -> if x mod 2 = 0 then x :: acc else acc) xs []
` },
        { p: 'Doing that with fold_left would build the list backwards and need a List.rev at the end. Doing it with fold_right does not — but fold_right is not tail-recursive, so on a very long list fold_left plus List.rev is the safer shape.' },
        { h: 'Carrying two things at once' },
        { p: 'An accumulator does not have to be a number or a list. A tuple lets you carry two things at once, which is how you fold with a running position or a running flag.' },
        { sample: `let alternating_sum (xs : int list) : int =
  let (total, _) =
    List.fold_left
      (fun (total, sign) x -> (total + (sign * x), -sign))
      (0, 1)
      xs
  in
  total
` },
        { tip: 'String.fold_left folds a string directly, one char at a time, with no conversion to a list first. It is usually what you want for scoring or counting over text.' },
      ]},

      { kind: 'exercise', slug: 'scrabble-score', aside: [
        { p: 'Two pieces: a function from a char to its value, and a fold that adds those up. Writing the first one as a match with several patterns per branch — `| \'D\' | \'G\' -> 2` — keeps the table readable.' },
      ]},
      { kind: 'exercise', slug: 'sum-of-multiples' },
      { kind: 'exercise', slug: 'luhn', aside: [
        { p: 'Pattern: process digits from the right. The doubling rule counts from the end, so reverse first and it becomes "every odd index" — which List.mapi expresses directly.' },
        { figure: `  "059"     digits   0  5  9

  reversed           9  5  0
  index              0  1  2
  doubled?           n  y  n
  contributes        9  1  0
                     ────────
  total 10 -> 10 mod 10 = 0` },
        { p: 'A doubled digit over 9 has its digits added, which is the same as subtracting 9: 5 doubles to 10, and 1 + 0 is 1.' },
        { p: 'Do the validation before the arithmetic: strip spaces, reject anything left under two characters, reject any non-digit. That leaves a clean list of digits to fold.' },
      ]},
    ],
  },

  {
    id: 'option',
    title: 'option and total functions',
    blurb: 'Making "this can fail" part of the type instead of a note in the docs.',
    steps: [
      { kind: 'read', blocks: [
        { h: 'Saying "this can fail" in the type' },
        { p: 'Some functions have no sensible answer for some inputs. The honest way to say so is in the return type: an \'a option is either None or Some of an \'a, and a caller cannot look at the value without deciding what to do about None.' },
        { sample: `let safe_div (a : int) (b : int) : int option =
  if b = 0 then None else Some (a / b)
` },
        { p: 'The alternative — raising an exception, or returning -1, or returning 0 and hoping — moves the problem to a place where the compiler has stopped helping. option keeps it where you can see it.' },
        { h: 'Taking one apart' },
        { p: 'You take an option apart with match, exactly like any other variant.' },
        { sample: `let describe (x : int option) : string =
  match x with
  | None -> "nothing"
  | Some n -> "got " ^ string_of_int n
` },
        { tip: 'Coming from Haskell: this is Maybe, with Some and None for Just and Nothing. What is missing is the machinery around it — with no typeclasses there is no Functor or Monad instance, so there is no fmap, no >>= and no do notation. The equivalents in the next step are ordinary functions in a module, and you call them by name.' },
      ]},

      { kind: 'read', blocks: [
        { h: 'The Option module' },
        { p: 'Matching every time gets noisy, so the Option module has the common moves. These three cover most of it.' },
        { sample: `let with_default = Option.value (Some 3) ~default:0
let doubled = Option.map (fun x -> x * 2) (Some 3)
let chained = Option.bind (Some 3) (fun x -> if x > 0 then Some (x * 2) else None)
` },
        { p: 'Option.value supplies a fallback. Option.map changes what is inside if there is anything inside. Option.bind is for the case where the function you are applying can itself fail — it flattens what would otherwise be an option option.' },
        { tip: 'Note the ~default: label. OCaml lets a function name its arguments, and you pass them by name in any order. You will meet these all over the standard library; they are not special syntax, just a nicer call.' },
        { h: 'Where options come from' },
        { p: 'The most common place an option shows up is a lookup that might find nothing. Anything in the standard library ending in _opt hands you one.' },
        { sample: `let lookup (key : string) (table : (string * int) list) : int =
  match List.assoc_opt key table with
  | None -> 0
  | Some n -> n
` },
      ]},

      { kind: 'exercise', slug: 'hamming', aside: [
        { p: 'The two strands having different lengths is not an error, it is an answer: there is no distance between them. That is what None is for, and checking it first leaves the rest of the function dealing only with the case that works.' },
      ]},
      { kind: 'exercise', slug: 'collatz-conjecture', aside: [
        { p: 'Pattern: guard the input once at the top, then recurse on the case you know is valid. Counting steps in an accumulator keeps the recursion tail-shaped, which matters here because some starting numbers take a few hundred steps.' },
      ]},
      { kind: 'exercise', slug: 'binary-search', aside: [
        { p: 'Pattern: carry the window you are still searching as two arguments, and stop when it closes. Arrays index with xs.(i) — round brackets, unlike a string’s square ones.' },
        { figure: `  [1;3;4;6;8;9;11]   find 6

  lo=0 hi=6 mid=3 -> 6  found
  lo=0 hi=2 mid=1 -> 3  small
  lo=2 hi=2 mid=2 -> 4  small
  lo=3 hi=2   window closed` },
      ]},
    ],
  },

  {
    id: 'variants-records',
    title: 'Variants and records',
    blurb: 'Making your own types: a value that is one of several things, or all of several things.',
    steps: [
      { kind: 'read', blocks: [
        { h: 'Declaring your own variant' },
        { p: 'option and list are not built into the language in any deep way. They are variants, and you can declare your own in one line. A variant type lists the shapes a value is allowed to take, and each shape can carry data.' },
        { sample: `type shape =
  | Circle of float
  | Rect of float * float

let area (s : shape) : float =
  match s with
  | Circle r -> Float.pi *. r *. r
  | Rect (w, h) -> w *. h
` },
        { p: 'The payoff is the match. Add a Triangle to the type and every function that matches on a shape stops compiling until you handle it — the compiler walks you round the codebase and shows you each place that now has a hole.' },
        { tip: 'Float arithmetic uses its own operators: +. -. *. /. and Float.pi. There is no overloading in OCaml, so 1 + 1.0 is a type error rather than a conversion. It feels pedantic for about a day.' },
        { h: 'A type that refers to itself' },
        { p: 'A variant can refer to itself, which is how you build a tree. This is exactly how list is defined, with :: as the constructor.' },
        { sample: `type tree =
  | Leaf
  | Node of tree * int * tree

let rec depth (t : tree) : int =
  match t with
  | Leaf -> 0
  | Node (l, _, r) -> 1 + max (depth l) (depth r)
` },
      ]},

      { kind: 'read', blocks: [
        { h: 'All of several things at once' },
        { p: 'Where a variant is one of several things, a record is all of several things at once, with a name on each field. You get the field with a dot.' },
        { sample: `type robot = { x : int; y : int; name : string }

let origin = { x = 0; y = 0; name = "R2" }
let moved = { origin with x = origin.x + 1 }
` },
        { p: 'That second line is the piece worth remembering. { r with field = ... } builds a new record that copies everything except the fields you name. Nothing is mutated — you get a new value — which is why a function that moves a robot can take one and return one.' },
        { h: 'The two together' },
        { p: 'Records and variants compose, and a record field is a fine place to keep a variant.' },
        { sample: `type direction = North | East | South | West

type pos = { x : int; y : int; facing : direction }

let advance (p : pos) : pos =
  match p.facing with
  | North -> { p with y = p.y + 1 }
  | South -> { p with y = p.y - 1 }
  | East -> { p with x = p.x + 1 }
  | West -> { p with x = p.x - 1 }
` },
        { tip: 'A variant whose cases carry nothing — North | East | South | West — is how you write an enumeration. Do that instead of using strings for a fixed set of options: a typo in a string is a bug you find at runtime, a typo in a constructor is a bug you find immediately.' },
      ]},

      { kind: 'exercise', slug: 'shapes' },
      { kind: 'exercise', slug: 'binary-tree', aside: [
        { p: 'Pattern: the recursion follows the type. insert has a case per constructor, and so does to_list; in both, the Node case does the same thing to the left and right subtrees.' },
        { p: 'Walking left, then the value, then right is what produces sorted output — the ordering is not in to_list, it is in what insert already guaranteed.' },
      ]},
      { kind: 'exercise', slug: 'robot-simulator', aside: [
        { p: 'Pattern: one function for a single instruction, then a fold to run a whole string of them. String.fold_left over the instructions with the robot as the accumulator is the entire run function.' },
        { p: 'Turning is a function from direction to direction and has nothing to do with position; keep it separate and the match in step stays short.' },
      ]},
    ],
  },

  {
    id: 'modules',
    title: 'Modules and the standard library',
    blurb: 'Where the collections live: Map, Set, Hashtbl, and the String and Char toolkits.',
    steps: [
      { kind: 'read', blocks: [
        { h: 'Every module is a namespace' },
        { p: 'Every file is a module and every module is a namespace, which is why the standard library reads as List.map and String.length rather than a flat pile of names. You can open a module to drop the prefix, but at this size it is clearer not to.' },
        { tip: 'Coming from Haskell: this is where the absence of typeclasses is felt rather than just noted. List.map is qualified because there is no class for it to dispatch on, so every container ships its own map in its own module. Haskell\'s one fmap covering every Functor has no counterpart — the module is what OCaml reuses, and a functor is how you parameterise one.' },

        { h: 'Building a module from a module' },
        { p: 'Some modules are built rather than used directly. Map and Set are parameterised by the type of their keys, and you make a concrete one by applying a functor — a function from modules to modules.' },
        { sample: `module SMap = Map.Make (String)

let counts =
  SMap.empty
  |> SMap.add "one" 1
  |> SMap.add "two" 2

let listed = SMap.bindings counts
` },
        { tip: 'Never compare two Maps or Sets with =. They are balanced trees, and two of them holding exactly the same things can have different shapes depending on insertion order. Compare SMap.bindings or SSet.elements — those are lists, and lists compare the way you expect.' },
        { h: 'The mutable alternative' },
        { p: 'Hashtbl is the mutable alternative: no functor, faster, and it changes in place rather than returning a new table. Hashtbl.replace overwrites a key while Hashtbl.add shadows it, and the difference is a classic afternoon lost — prefer replace unless you specifically want the stack.' },
        { sample: `let tally (words : string list) : (string * int) list =
  let table = Hashtbl.create 16 in
  List.iter
    (fun w -> Hashtbl.replace table w (1 + Option.value (Hashtbl.find_opt table w) ~default:0))
    words;
  Hashtbl.fold (fun k v acc -> (k, v) :: acc) table [] |> List.sort compare
` },
      ]},

      { kind: 'read', blocks: [
        { h: 'The String toolkit' },
        { p: 'The String and Char modules are where most text work happens. Strings are immutable, indexed with s.[i], and never confused with a char.' },
        { sample: `let shout (s : string) : string = String.uppercase_ascii s
let parts = String.split_on_char ' ' "one two three"
let trimmed = String.trim "  padded  "
let found = String.contains "hello" 'e'
` },
        { h: 'Characters as numbers' },
        { p: 'Char.code and Char.chr cross between a character and its number, which is how you shift an alphabet or test for a digit without a lookup table.' },
        { sample: `let is_digit (c : char) : bool = c >= '0' && c <= '9'

let digit_value (c : char) : int = Char.code c - Char.code '0'

let shift_letter (c : char) (n : int) : char =
  let a = Char.code 'a' in
  Char.chr (a + ((Char.code c - a + n) mod 26))
` },
        { tip: 'compare is a single polymorphic function that orders almost anything — ints, strings, tuples, lists of tuples — which is why List.sort compare works without you writing a comparison. It is also why List.sort_uniq compare is the shortest way to deduplicate.' },
      ]},

      { kind: 'exercise', slug: 'word-count' },
      { kind: 'exercise', slug: 'anagram', aside: [
        { p: 'Pattern: reduce each word to a canonical form and compare those. Lowercasing and sorting the characters is a form two words share exactly when they are anagrams.' },
        { p: 'A word is not its own anagram, so compare the lowercased words as well as their keys before keeping a candidate.' },
      ]},
      { kind: 'exercise', slug: 'nucleotide-count' },
      { kind: 'exercise', slug: 'isogram', aside: [
        { p: 'Pattern: a question about repeats is a question about lengths. Keep only the letters, deduplicate, and compare the two counts.' },
      ]},
    ],
  },

  {
    id: 'mutability',
    title: 'Mutability, arrays and exceptions',
    blurb: 'Where OCaml stops being a pure language, and why that is sometimes the right answer.',
    steps: [
      { kind: 'read', blocks: [
        { h: 'When mutation is the clearer answer' },
        { p: 'Everything so far has built new values rather than changing old ones, and that is the default worth keeping. But OCaml is not a pure language, and for some problems a mutable cell or an array is simply the clearer solution rather than a compromise.' },

        { h: 'A one-slot box' },
        { p: 'A ref is a one-slot mutable box. You make one with ref, read it with !, and write it with :=.' },
        { sample: `let count_vowels (s : string) : int =
  let n = ref 0 in
  String.iter (fun c -> if String.contains "aeiou" c then incr n) s;
  !n
` },
        { p: 'incr r is r := !r + 1. Note the semicolon: it sequences two expressions, and the one before it must have type unit — which is what String.iter returns and what an assignment returns.' },
        { tip: 'The commonest beginner error here is writing n instead of !n and getting a type error about int ref versus int. The ! is not "not"; negation is the function not.' },
        { h: 'Loops' },
        { p: 'Loops come in two shapes and both evaluate to unit, so they are only useful for their effects.' },
        { sample: `let triangle (n : int) : int =
  let total = ref 0 in
  for i = 1 to n do
    total := !total + i
  done;
  !total
` },
      ]},

      { kind: 'read', blocks: [
        { h: 'Arrays' },
        { p: 'An array is a fixed-length mutable sequence. It indexes with round brackets, assigns with <-, and unlike a list it gives you any element in constant time — which is exactly what a sieve needs.' },
        { sample: `let squares (n : int) : int array =
  let a = Array.make n 0 in
  for i = 0 to n - 1 do
    a.(i) <- i * i
  done;
  a
` },
        { p: 'Array.make n x builds an array of n copies of x. Array.length, Array.to_list and Array.of_list get you between arrays and the List toolkit.' },
        { h: 'Exceptions' },
        { p: 'The other escape hatch is exceptions. You raise one with raise or failwith, and catch one with a try ... with that looks exactly like a match — because it is one, over the exception type.' },
        { sample: `let safe_head (xs : int list) : int option =
  try Some (List.hd xs) with
  | Failure _ -> None
` },
        { tip: 'Prefer returning an option to raising. Catching an exception is fine at a boundary — around a library function that raises, as above — but a function of your own that can fail should say so in its type. The stub you are given in each problem raises Failure "implement me" precisely so that an unimplemented function fails loudly rather than quietly returning something wrong.' },
      ]},

      { kind: 'exercise', slug: 'sieve', aside: [
        { p: 'Pattern: an array of flags, one per number, and no division anywhere. Walk up from 2; when you find a number still unmarked, mark every multiple of it.' },
        { figure: `  2  3  4  5  6  7  8  9 10
  ─────────────────────────
  2: mark 4 6 8 10
  3: mark 9
  5: 5*5 = 25, past the end
  left: 2 3 5 7` },
        { p: 'Start marking at i * i rather than 2 * i: everything below that was already marked by a smaller factor. That is also the test for when to stop.' },
      ]},
      { kind: 'exercise', slug: 'matching-brackets', aside: [
        { p: 'Pattern: a stack, and a list is one. Push an opener on the front, and on a closer check that the front is the matching opener and drop it. Balanced means the stack is empty at the end.' },
        { p: 'You do not need a ref for this one — carrying the stack as an argument is the same idea without the mutation. Both are worth writing once.' },
      ]},
      { kind: 'exercise', slug: 'atbash-cipher', aside: [
        { p: 'Pattern: filter, then transform, then group. Doing the three in that order means the grouping never has to think about punctuation.' },
        { p: 'The mapping is its own arithmetic: the distance from a is the distance back from z. Char.code and Char.chr are all it takes, and Buffer is the tidy way to assemble the grouped output.' },
      ]},
    ],
  },

  {
    id: 'sequences',
    title: 'Sequences and mixed practice',
    blurb: 'Describing a sequence without building it, then problems about approach rather than syntax.',
    steps: [
      { kind: 'read', blocks: [
        { h: 'A description rather than a collection' },
        { p: 'A list exists all at once. A Seq.t is a description of how to produce elements one at a time, and nothing happens until something asks. That makes an unbounded sequence a perfectly ordinary value.' },
        { code: 'type \'a t = unit -> \'a node  (* and node = Nil | Cons of \'a * \'a t *)' },
        { tip: 'Coming from Haskell: laziness is opt-in here, and this type is what it costs. In Haskell [1..] and take 5 primes work because every list is already lazy; in OCaml a list is always fully built, so an infinite one has to be a different type that you reach for deliberately.' },

        { h: 'Writing one by hand' },
        { p: 'A sequence is a function from unit to either "nothing more" or "this element, and the rest". Writing one directly is less frightening than it sounds.' },
        { sample: `let rec counting (n : int) : int Seq.t =
  fun () -> Seq.Cons (n, counting (n + 1))

let first_five = counting 1 |> Seq.take 5 |> List.of_seq
` },
        { p: 'counting 1 is infinite and costs nothing to make. Seq.take bounds it, List.of_seq is what finally forces the elements to exist. Leave the take out and the of_seq runs forever — the laziness buys you nothing if you then ask for all of it.' },
        { sample: `let evens = Seq.ints 0 |> Seq.filter (fun x -> x mod 2 = 0)
let first_three = evens |> Seq.take 3 |> List.of_seq
` },
      ]},

      { kind: 'read', blocks: [
        { h: 'The same vocabulary, later' },
        { p: 'Seq has the same vocabulary as List — map, filter, fold_left — and the same shape of code works on both. The difference is only when the work happens.' },
        { tip: 'A Seq.t is a function, so comparing two of them with = raises Invalid_argument "compare: functional value". Convert to a list first, and never let a tested expression hand back a sequence.' },

        { h: 'What the last problems are for' },
        { p: 'The problems that follow do not teach you anything new about the language. Everything they need — matching, folds, pipelines, records, arrays — has already been covered. What they ask for is picking the right shape of solution, which is the part that stays hard after the syntax stops being.' },
        { p: 'Each comes with a note on the pattern it wants. Read it, then look away and try to reconstruct why that shape fits before you start typing.' },
      ]},

      { kind: 'exercise', slug: 'fibonacci', aside: [
        { p: 'Pattern: carry both numbers you need in the generator. Each step emits the first and continues with the second and their sum, which is the whole sequence in one line.' },
        { figure: `  from a b
    emits a, then continues
    as  from b (a+b)

  from 0 1  ->  0
  from 1 1  ->  1
  from 1 2  ->  1
  from 2 3  ->  2` },
      ]},
      { kind: 'exercise', slug: 'acronym', aside: [
        { p: 'Pattern: one pass with a flag for "the next letter starts a word". A separator sets the flag; a letter takes it, uses it, and clears it.' },
        { p: 'The apostrophe is the awkward case: it is not a separator, so "Halley’s" is one word. Decide what counts as a letter before you write the loop.' },
      ]},
      { kind: 'exercise', slug: 'armstrong-numbers' },
      { kind: 'exercise', slug: 'run-length-encoding', aside: [
        { p: 'Pattern: two loops for encoding — an outer one over the runs, an inner one that measures how long the current run is. Buffer is the right accumulator because you are appending characters and numbers alternately.' },
        { p: 'Decoding is the mirror: collect digits until you hit a non-digit, and that non-digit is the character to repeat. No digits collected means a run of one.' },
      ]},
      { kind: 'exercise', slug: 'roman-numerals', aside: [
        { p: 'Pattern: greedy subtraction against a lookup table. Put the values in descending order and include the subtractive pairs — 900 as CM, 400 as CD, 90 as XC — as entries in their own right rather than special cases in the code.' },
        { p: 'Then the algorithm is: take the largest entry that fits, emit its letters, subtract, repeat. The table does the thinking, which is the point of the pattern.' },
      ]},
      { kind: 'exercise', slug: 'allergies', aside: [
        { p: 'Pattern: a bit per item. land masks a single bit out of the score, and 1 lsl i is the mask for position i — so testing an allergy is one expression once you know its index.' },
        { p: 'List.filteri gives you the index alongside each allergen, which turns list_allergies into a single filter.' },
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

if (typeof module !== 'undefined' && module.exports) module.exports = { LESSONS, flattenSpine };
