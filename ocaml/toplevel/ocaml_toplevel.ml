(* The engine. An OCaml toplevel compiled to JavaScript, exposed to the app as a
   tiny synchronous API on `window.OCamlTop`.
   
   Why a toplevel and not a batch compiler: there is no OCaml batch compiler that runs in a
   browser. wasm_of_ocaml cannot build one either (no dynlink), so js_of_ocaml's toplevel is
   the only engine available. That makes the unit of work a *phrase*, not a file.
   
   Two things the toplevel gives us for free, and the harness leans on both:
     * a generic value printer derived from the typer, which is what replaces Haskell's `show`
     * error locations relative to the string passed to each `run`, so they map straight onto
       editor lines with no offset arithmetic *)

open Js_of_ocaml
open Js_of_ocaml_toplevel

(* JsooTop sends toplevel answers to the formatter we hand it, but sends *errors* to
   Format.err_formatter — i.e. the stderr channel — so both have to be captured. *)
let out = Buffer.create 8192
let err = Buffer.create 2048

let () =
  Sys_js.set_channel_flusher stdout (Buffer.add_string out);
  Sys_js.set_channel_flusher stderr (Buffer.add_string err)

(* Location.error_of_exn is the compiler's own registered-error lookup, so this covers every
   error the typer, lexer and parser can raise — including ones added by a future OCaml —
   rather than the fixed list of exception constructors it is tempting to match on. *)
let error_loc e =
  match Location.error_of_exn e with
  | Some (`Ok report) -> Some report.Location.main.loc
  | Some `Already_displayed | None -> None

let position p =
  Lexing.(p.pos_lnum, p.pos_cnum - p.pos_bol)

let error_object loc =
  let line, col = position loc.Location.loc_start in
  let end_line, end_col = position loc.Location.loc_end in
  Js.Unsafe.obj
    [| "line", Js.Unsafe.inject line
     ; "col", Js.Unsafe.inject col
     ; "endLine", Js.Unsafe.inject end_line
     ; "endCol", Js.Unsafe.inject end_col
    |]

(* `run code printval` evaluates every phrase in `code` and returns what it produced.

   The whole buffer is parsed with the `use_file` grammar rather than one `;;`-terminated
   phrase at a time. That is what lets a learner write ordinary OCaml —

       let helper x = x * 2
       let solve xs = List.map helper xs

   — with no `;;` anywhere, which they would otherwise be forced to type and would then carry
   into every file they write outside this app. It also means one lexbuf spans the whole
   buffer, so a reported line number is the line the learner is looking at. *)
let run code printval =
  Buffer.clear out;
  Buffer.clear err;
  let errors = ref [] in
  let note e =
    (match error_loc e with
    | Some loc -> errors := error_object loc :: !errors
    | None -> ());
    Errors.report_error Format.err_formatter e
  in
  let answers = Buffer.create 1024 in
  let ppf = Format.formatter_of_buffer answers in
  let lb = Lexing.from_string (Js.to_string code) in
  Location.init lb "//toplevel//";
  Location.input_lexbuf := Some lb;
  (try
     let phrases = !Toploop.parse_use_file lb in
     (* A phrase that raises stops the run: the phrases after it were written expecting its
        bindings to exist, and reporting the resulting cascade of "Unbound value" would bury
        the one error that matters. *)
     List.iter
       (* No ppx preprocessing: JsooTop.execute applies js_of_ocaml's own ppx so that phrases
          can use `##` JavaScript interop, which is not something this app ever wants a
          learner to write. *)
       (fun phr -> ignore (Toploop.execute_phrase (Js.to_bool printval) ppf phr : bool))
       phrases
   with
  | e -> note e);
  Format.pp_print_flush ppf ();
  Js.Unsafe.obj
    [| "out", Js.Unsafe.inject (Js.string (Buffer.contents out))
     ; "answers", Js.Unsafe.inject (Js.string (Buffer.contents answers))
     ; "err", Js.Unsafe.inject (Js.string (Buffer.contents err))
     ; "errors", Js.Unsafe.inject (Js.array (Array.of_list (List.rev !errors)))
    |]

let initialize () =
  JsooTop.initialize ();
  (* Each phrase is compiled to JavaScript at runtime, and js_of_ocaml 5.6's global
     dead-code pass drops the phrase's own constant globals — so `"hi";;` evaluates to
     undefined, `String.length "hello"` reads .length off nothing, and a constructor
     prints as <unknown constructor>. Anything computed from a stdlib call survives, which
     is what makes the bug look intermittent rather than total. Turn the pass off. *)
  Js_of_ocaml_compiler.Config.Flag.disable "globaldeadcode";
  (* The default printer elides long structures with `...`, which would turn a genuine
     "expected X but got Y" into two identical-looking truncations. *)
  Toploop.max_printer_depth := 1000;
  Toploop.max_printer_steps := 100000;
  Js.undefined

(* Between runs the environment is rebuilt from scratch, so a binding left behind by one
   problem cannot make the next one pass. Cheap — it is the 5 MB of JavaScript above this
   that is expensive, and that is parsed once. *)
let reset () =
  Toploop.initialize_toplevel_env ();
  Js.undefined

let () =
  Js.Unsafe.global##.OCamlTop :=
    Js.Unsafe.obj
      [| "initialize", Js.Unsafe.inject (Js.wrap_callback initialize)
       ; "reset", Js.Unsafe.inject (Js.wrap_callback reset)
       ; "run", Js.Unsafe.inject (Js.wrap_callback run)
      |]
