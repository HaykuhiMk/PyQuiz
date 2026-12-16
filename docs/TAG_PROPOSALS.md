# Misconception tags for the 98 production-only questions (proposal)

**Decision (owner, 2026-12-16): the 15 "sure" tags are approved; the 14 uncertain ones are
deferred.**
- **Approved:** the 15 sure tags, on 14 questions, are in `backend/database/contentFixesTags.json`
  and applied with `applyContentFixes.js --fixes contentFixesTags.json` (`DEPLOY_RUNBOOK.md` §11).
  Checked before approval: `generators.map-returns-list` covers `filter` as well as `map` (its
  belief is "`map`/`filter`/`zip` return lists", `CONCEPT_GRAPH.md` §3), so the sure tag on
  `67e05cb0…` (#9, a `filter` question) stays.
- **Deferred: decide with real answer data from `AnswerEvent`.** Not applied; they stay listed here,
  marked **(uncertain)** below:

| # | Question | Option | Proposed misconception |
|---|---|---|---|
| 4 | `67e503a6…` | `Helen` | `classes.class-attribute-per-instance` |
| 5 | `67e50716…` | `3` | `classes.augmented-assignment-updates-class` |
| 7 | `67e2b6de…` | `Bad index After fetch` | `exceptions.most-specific-handler-wins` |
| 7 | `67e2b6de…` | `Bad index The end?` | `exceptions.most-specific-handler-wins` |
| 9 | `67e05cb0…` | `<class 'list'> \| [4, 8]` | `generators.map-returns-list` |
| 9 | `67e05cb0…` | `<class 'list'> \| [9] \| []` | `generators.map-returns-list` |
| 9 | `67e05cb0…` | `<class 'list'> \|` | `generators.map-returns-list` |
| 10 | `67e19688…` | `10 test 12` | `generators.call-runs-body` |
| 11 | `67e2b610…` | `[0, 1, 2, 3, 4, 5, StopIteration]` | `loops.range-includes-stop` |
| 14 | `67e2e978…` | `Box Box2D` | `inheritance.parent-init-runs-automatically` |
| 15 | `67e2eb67…` | `Box2D Box3D` | `inheritance.parent-init-runs-automatically` |
| 16 | `67e2f1c1…` | `Box Magic` | `inheritance.parent-init-runs-automatically` |
| 17 | `67e05fd9…` | `False` | `mutability.arguments-are-copied` |
| 19 | `67e06be9…` | `['i']` | `scope.loop-comprehension-scope-confusion` |

`backend/database/tagProposals.json` stays the full proposal (all 29, with their confidence); nothing
reads it at run time.

**Source:** question content only, from `tmp/qa/questions.json` (the export of `pyquiz_qa`, an exact local copy of production after the first round of content fixes), with `contentFixes2.json` applied, which is how production looks since the 2026-12-11 deploy. No database was used.

**Where `contentFixes3.json` changes a question's options or code** (13 questions, marked **after contentFixes3**), the proposal uses its new options. Tags match options by exact text and `applyContentFixes.js` refuses a change that would drop a tag, so those tags can only go in after part 2 is applied.

**Rule used** (`docs/CONCEPT_GRAPH.md` §3): a wrong option is tagged only when one listed misconception explains choosing it; "none" when two beliefs fit, when something else is the decisive reason it is wrong, or for catch-alls and beliefs the taxonomy lacks ("Gap belief"). An option that needs one listed misconception plus further slips is tagged; the reason names the slips. **Uncertain** marks a close call; the reason says why. No feedback text is proposed: as with the seed tags, feedback can follow for the `-confusion` tags once the tags are approved.

**Checked:** every wrong option of the 98 questions has exactly one proposal, with its exact text; no answer is listed; every id is one of the 57; no question has duplicate options. The proposals were drafted per topic group and every tag was reviewed again; see "Review notes".

## Counts

**98 questions, 728 wrong options: 29 tagged (15 sure, 14 uncertain), 699 "none".** 19 questions get at least one tag.

| Misconception | Options | Of them uncertain | Questions |
|---|---|---|---|
| `inheritance.parent-init-runs-automatically` | 6 | 3 | 4 |
| `generators.map-returns-list` | 4 | 3 | 1 |
| `classes.augmented-assignment-updates-class` | 3 | 1 | 2 |
| `exceptions.most-specific-handler-wins` | 3 | 2 | 1 |
| `loops.range-includes-stop` | 2 | 1 | 1 |
| `classes.class-attribute-per-instance` | 1 | 1 | 1 |
| `classes.equality-compares-attributes` | 1 | 0 | 1 |
| `classes.self-is-optional` | 1 | 0 | 1 |
| `exceptions.caught-exception-keeps-propagating` | 1 | 0 | 1 |
| `functions.default-argument-fresh` | 1 | 0 | 1 |
| `generators.call-runs-body` | 1 | 1 | 1 |
| `generators.reusable` | 1 | 0 | 1 |
| `mutability.arguments-are-copied` | 1 | 1 | 1 |
| `scope.assignment-reads-global-first` | 1 | 0 | 1 |
| `scope.loop-comprehension-scope-confusion` | 1 | 1 | 1 |
| `types.implicit-str-number-coercion` | 1 | 0 | 1 |

## Review notes

**How these were made.** The 98 questions were drafted in four topic groups (functions;
inheritance and exceptions; classes and the small topics; scope and generators). Tags were
checked, where the belief can be simulated, by running the snippet changed to follow it; every
proposed tag was then reviewed again against the code. One review change: `0 Hi 1 Hi 2 Hi 3 Hi 4 Hi 5 Hi`
(`67e2d884…`) is now "none" (see the next point).

**How close calls were decided, so the same case gets the same verdict everywhere:**
- the listed belief plus **one** further slip: tagged, **uncertain** (rule: tagged despite
  further slips); the reason names the slip;
- the listed belief plus **two or more** further slips: "none" (too garbled for one
  misconception to explain the choice);
- an option that needs **two listed** misconceptions at once: tagged with the one that decides
  the visible difference, **uncertain**;
- an option a second, unlisted belief also explains: "none", or **uncertain** where the second
  belief is a stretch; the reason names it.

**Box Magic (`67e2f3bff5addb214fc6a82d`, `CONTENT_FIXES.md` §5): "none".** The MRO is MagicBox,
Box, Box2D, Box3D, object (checked by running it). `inheritance.super-means-parent-class` doesn't
predict `Box2D Box3D Magic`: taken literally, `super(Box2D, self)` meaning Box2D's direct parent
(`object`) gives `Magic`. The option needs two unlisted beliefs (`super(Box2D, self)` starts at
Box2D itself, and the call then continues through the rest of the MRO). `Magic` is also "none":
the direct-parent reading and "`super()` with arguments calls nothing" both predict it.

**Gap beliefs that came up repeatedly** (not in the 57; candidates if the taxonomy grows):
- plain assignment through an instance (`p.name = …`) changes the class attribute (the graph has
  only the `+=` case, `classes.augmented-assignment-updates-class`);
- a bare `super()` (without `.__init__()`) calls the parent's `__init__`;
- `super(X, self)` starts the search at `X` itself;
- `global` and `nonlocal` confused; `nonlocal` falling back to the global;
- `*args` receiving a list's items rather than the list;
- `__new__` and `__init__`: when `__init__` runs if `__new__` returns something else;
- `return` in `finally`: which return value wins;
- `zip` padding the shorter input; `enumerate` yielding `(value, index)`;
- the first parameter must be named `self`.

**Content noticed while tagging (no change proposed here; for a later content pass):**
- `67e171bdf5addb214fc6a7d3`: `return` inside `finally`; Python 3.14 prints
  `SyntaxWarning: 'return' in a 'finally' block` (PEP 765) on stderr. The answer `2` still holds;
  the explanation could mention the warning.
- `67e06be9be7a85e233ca818c` (comprehension variable after the comprehension, answer Error): none
  of its 13 other options is `i`, which is what the scope belief actually predicts, so the
  question can't record that misconception cleanly.
- `67e0595cbe7a85e233ca816a` and `67e05cb0be7a85e233ca8170` (chained `filter`): the second result
  is `[]` whether or not the first iterator is exhausted, so they can't tell
  `generators.reusable` from the correct model.
- `67e03a6c35e5165a41bbb39c`: `True` and `False` are options although nothing in the code can
  print them. `67e03b6f35e5165a41bbb39e`, `67e03c1535e5165a41bbb3a0` and
  `67e03dc235e5165a41bbb3a4` have 16 options each, mostly 77/88/99 combinations no belief
  explains.
- `67e03dc235e5165a41bbb3a4`: the explanation's first sentence ("prints its value (which will be
  88…)") muddles the order; the answer `88 | 77 | 77` is right.
- `67e04b86be7a85e233ca815f` (part 2's options): the explanation says `my_list` "is unpacked
  into" `it`; `it` is `(my_list,)`. The answer is right.
- `67e067c7be7a85e233ca8183`: secondary topic `loops`, but the snippet has no loop (it tests
  keyword-only parameters); one option contains `[ ]`.
- `67e2e978f5addb214fc6a819`: the explanation still opens with "super() is called incorrectly",
  which reads as if the code errors (it doesn't).
- `67e2eec5f5addb214fc6a821` and `67e50836f5addb214fc6a849`: explanations without the 📌/🔻
  formatting the others use.

**Answers:** all 98 questions, in the versions the tags are proposed for, pass `npm run verify-questions -- --require-checked` on Python 3.9.6 and 3.14.7 (98 of 98 on each).

## Contents

Questions with at least one proposed tag; the others (all "none") follow them, in the same per-question format.

1. `67e2dbc0f5addb214fc6a7fc` (classes): Method defined without self parameter. 1 tag(s)
2. `67e2dddaf5addb214fc6a800` (classes): Default == on two attribute-less instances. 1 tag(s) · after contentFixes3
3. `67e2e007f5addb214fc6a80a` (classes): self.attr += 1 creates instance attribute. 1 tag(s)
4. `67e503a6f5addb214fc6a841` (classes): Class attribute change seen by existing instance. 1 tag(s), 1 uncertain
5. `67e50716f5addb214fc6a847` (classes): Class vs instance counter with __new__ guard. 2 tag(s), 1 uncertain
6. `67e17359f5addb214fc6a7d9` (exceptions): `'1' != 1` raises and catches `UserWarning`. 1 tag(s)
7. `67e2b6def5addb214fc6a7e5` (exceptions): handler order: `except BaseException` before `IndexError`. 4 tag(s), 2 uncertain · after contentFixes3
8. `67e04c89be7a85e233ca8163` (functions): mutable default list shared across calls. 1 tag(s)
9. `67e05cb0be7a85e233ca8170` (functions): filter type and chained filter results. 4 tag(s), 3 uncertain
10. `67e19688f5addb214fc6a7de` (generators): Calling a generator function runs nothing. 1 tag(s), 1 uncertain · after contentFixes3
11. `67e2b610f5addb214fc6a7e3` (generators): list() of a generator over range(5). 2 tag(s), 1 uncertain
12. `67e2ba44f5addb214fc6a7ed` (generators): list() of a partly consumed generator. 1 tag(s)
13. `67e2e816f5addb214fc6a817` (inheritance): subclass `__init__` does not run parent `__init__`. 1 tag(s)
14. `67e2e978f5addb214fc6a819` (inheritance): bare `super()` calls no parent method. 1 tag(s), 1 uncertain
15. `67e2eb67f5addb214fc6a81d` (inheritance): multilevel: no parent `__init__` calls. 2 tag(s), 1 uncertain
16. `67e2f1c1f5addb214fc6a829` (inheritance): multiple inheritance, own `__init__`, no `super()`. 2 tag(s), 1 uncertain
17. `67e05fd9be7a85e233ca817b` (mutability): Function mutates list argument; identity unchanged. 1 tag(s), 1 uncertain
18. `67e038e335e5165a41bbb396` (scope): Reading a name before its local assignment. 1 tag(s)
19. `67e06be9be7a85e233ca818c` (scope): Comprehension variable does not leak. 1 tag(s), 1 uncertain

---

## Questions with proposed tags

### 1: `67e2dbc0f5addb214fc6a7fc`

**What it tests:** Method defined without self parameter. **Topic:** classes (also functions). **Difficulty:** easy.

```python
class Test: 
    def what():
        print("what")
        pass
t = Test()
t.what()
```

**Answer:** `Error: TypeError`

| Wrong option | Proposed tag | Reason |
|---|---|---|
| `what` | `classes.self-is-optional` | Expects `t.what()` to work even though `what` has no `self` parameter. |
| `There is no output as the pass keyword is used.` | none | Gap belief: `pass` suppresses output of the whole method. |
| `Error: AttributeError` | none | Invented error; the method exists on the class. |
| `Error: SyntaxError` | none | Gap belief: a missing `self` is a syntax error; the definition is valid. |
| `Test` | none | No single wrong belief produces this output; a careless trace or guess. |

### 2: `67e2dddaf5addb214fc6a800`

**What it tests:** Default == on two attribute-less instances. **Topic:** classes (also mutability). **Difficulty:** easy. **After contentFixes3**: these are its new options.

```python
class MyFirstClass:
    pass

a = MyFirstClass()
b = MyFirstClass()

print(a == b)
```

**Answer:** `False`

| Wrong option | Proposed tag | Reason |
|---|---|---|
| `True` | `classes.equality-compares-attributes` | Expects two instances with the same (no) attributes to be `==`. |
| `None` | none | Catch-all distractor; choosing it reveals no specific belief. |
| `Error` | none | Invented error; comparing instances is valid. |

### 3: `67e2e007f5addb214fc6a80a`

**What it tests:** self.attr += 1 creates instance attribute. **Topic:** classes (also mutability). **Difficulty:** easy.

```python
class Test:
    attr1 = 12
    attr2 = 'hello'
    def access(self):
        print(self.attr1)
        self.attr1 += 1

test = Test()
test.access()

test2 = Test()
test2.access()
```

**Answer:** `12 12`

| Wrong option | Proposed tag | Reason |
|---|---|---|
| `12 13` | `classes.augmented-assignment-updates-class` | If `self.attr1 += 1` updated `Test.attr1`, `test2` would print `13`, giving `12 13`. |
| `hello` | none | Prints the wrong attribute; a careless trace. |
| `1 1` | none | No single wrong belief produces this output; a careless trace or guess. |
| `AttributeError: 'Test' object has no attribute 'attr1'` | none | Gap belief: instances cannot see class attributes. |
| `12 None` | none | Gap belief: `test2` has no value for `attr1` after the first call; no listed belief. |

### 4: `67e503a6f5addb214fc6a841`

**What it tests:** Class attribute change seen by existing instance. **Topic:** classes. **Difficulty:** easy.

```python
class Person:
    name = "Helen"
    def get_name(self):
        return self.name
p1 = Person()
Person.name = "Alice"
print(p1.get_name())
```

**Answer:** `Alice`

| Wrong option | Proposed tag | Reason |
|---|---|---|
| `Helen` | `classes.class-attribute-per-instance` **(uncertain)** | If each instance kept its own copy of the class attribute, `p1` would still have `Helen`; close because the listed belief is about a mutable list in the class body, while here the class attribute is rebound, and a gap belief (methods see values from creation time) fits too. |
| `Error` | none | Catch-all distractor; choosing it reveals no specific belief. |
| `Nothing` | none | Catch-all distractor; choosing it reveals no specific belief. |
| `None` | none | Catch-all distractor; choosing it reveals no specific belief. |

### 5: `67e50716f5addb214fc6a847`

**What it tests:** Class vs instance counter with __new__ guard. **Topic:** classes (also mutability). **Difficulty:** easy.

```python
class Person:
    name = "Helen"
    counter = 0
    def __init__(self):
        self.counter += 1
    def __new__(orig):
        if (orig.counter <= 1):
            return super(Person, orig).__new__(orig)
        return None
p = Person()
p1 = Person()
p2 = Person()
print(p.counter)
```

**Answer:** `1`

| Wrong option | Proposed tag | Reason |
|---|---|---|
| `0` | none | Gap belief: `self.counter += 1` doesn't change `p.counter`, or `p.counter` reads the class attribute. |
| `2` | `classes.augmented-assignment-updates-class` | If `self.counter += 1` updated `Person.counter`, `p1` makes it 2, `__new__` returns `None` for `p2`, and `p.counter` reads 2. |
| `3` | `classes.augmented-assignment-updates-class` **(uncertain)** | Needs `self.counter += 1` to update the class counter plus overlooking that `__new__` returns `None` once the counter is above 1; close because that second slip is substantial. |
| `Error` | none | Gap belief: returning `None` from `__new__` raises an error; nothing raises here. |
| `Nothing` | none | Catch-all distractor; choosing it reveals no specific belief. |
| `None` | none | Gap belief: `p` becomes `None`; only `p2` is `None`, and `print(p.counter)` doesn't print `p`. |

### 6: `67e17359f5addb214fc6a7d9`

**What it tests:** `'1' != 1` raises and catches `UserWarning`. **Topic:** exceptions (also types). **Difficulty:** easy.

```python
try:
    if '1' != 1:
        raise UserWarning;
    else:
        print("UserWarning has not occurred.")
except UserWarning:
    print ("UserWarning has occurred.")
```

**Answer:** `UserWarning has occurred.`

| Wrong option | Proposed tag | Reason |
|---|---|---|
| `UserWarning has not occurred.` | `types.implicit-str-number-coercion` | Expects `'1'` to be converted to the number 1, so `'1' != 1` is `False` and the `else` branch prints. |
| `Error` | none | Generic error distractor (e.g. the stray `;` or an uncaught warning); no specific belief. |
| `Nothing` | none | Catch-all distractor; choosing it reveals no specific belief. |
| `None of the mentioned.` | none | Catch-all distractor; choosing it reveals no specific belief. |
| `BaseException` | none | Invented output; nothing prints an exception class here. |
| `None` | none | Catch-all distractor; choosing it reveals no specific belief. |

### 7: `67e2b6def5addb214fc6a7e5`

**What it tests:** handler order: `except BaseException` before `IndexError`. **Topic:** exceptions (also slicing, lists). **Difficulty:** medium. **After contentFixes3**: these are its new options.

```python
from typing import Iterable
def fetcher(obj: Iterable, index: int): print(obj[index])

def after(x): 
    try:
        fetcher(x, 6) 
    except BaseException:
        print("Caught")
    except IndexError:
        print("Bad index")
    finally:
        print("After fetch") 

ls = [1, 2, 3, 4]
after(ls)
print("The end?")
```

**Answer:** `Caught After fetch The end?`

| Wrong option | Proposed tag | Reason |
|---|---|---|
| `Error` | none | Generic error distractor; choosing it reveals no specific belief. |
| `Nothing` | none | Catch-all distractor; choosing it reveals no specific belief. |
| `The end?` | none | Ignores both the handler and `finally`; no specific belief. |
| `After fetch` | none | Believes the error is not caught (and also skips "The end?"); no listed belief. |
| `Caught After fetch` | `exceptions.caught-exception-keeps-propagating` | Catches the error and runs `finally`, but expects the handled error to still stop the program before `print("The end?")`. |
| `After fetch The end?` | none | Expects no handler output yet normal continuation; no consistent belief. |
| `Bad index After fetch The end?` | `exceptions.most-specific-handler-wins` | Expects the more specific `except IndexError` to be chosen over the earlier `except BaseException`. |
| `Bad index After fetch` | `exceptions.most-specific-handler-wins` **(uncertain)** | Needs the specific handler to win, plus a second listed belief (`exceptions.caught-exception-keeps-propagating`, the program stops before "The end?"), so either id could carry the tag. |
| `Bad index The end?` | `exceptions.most-specific-handler-wins` **(uncertain)** | Needs the specific handler to win, plus a gap slip that `finally` is skipped once the exception is handled; close because the second slip is large. |
| `Caught The end?` | none | Gap belief: `finally` is skipped when the exception is handled by an `except` clause. |
| `None` | none | Catch-all distractor; choosing it reveals no specific belief. |

### 8: `67e04c89be7a85e233ca8163`

**What it tests:** mutable default list shared across calls. **Topic:** functions (also mutability, lists, tuples). **Difficulty:** easy.

```python
def foo(ls = []):
    ls.append((1, 2))
    print(ls)
    return ls
foo()
ls = foo(['Python'])
foo()
```

**Answer:** `[(1, 2)] ['Python', (1, 2)] [(1, 2), (1, 2)]`

| Wrong option | Proposed tag | Reason |
|---|---|---|
| `[(1, 2)] ['Python', (1, 2)] [(1, 2)]` | `functions.default-argument-fresh` | Expects the default `ls=[]` to be a new empty list on the third call, so it prints `[(1, 2)]` instead of `[(1, 2), (1, 2)]`. |
| `[(1, 2)] ['Python', (1, 2)] ['Python', (1, 2), (1, 2)]` | none | Gap belief: a list passed once (or the global `ls`) replaces the default for later calls. |
| `AttributeError: 'str' object has no attribute 'append'` | none | Treats the argument `['Python']` as a string; invented error, no listed belief. |
| `Error` | none | Generic error distractor; choosing it reveals no specific belief. |

### 9: `67e05cb0be7a85e233ca8170`

**What it tests:** filter type and chained filter results. **Topic:** functions (also generators, numbers). **Difficulty:** easy.

```python
seq = [1, 2, 4, 5, 8, 9, 13, 17]
result = filter(lambda x: x % 3 == 0, seq)
print(type(result), end = " | ")
result = filter(lambda x: x % 4 == 0, result)
print(list(result))
```

**Answer:** `<class 'filter'> \| []`

| Wrong option | Proposed tag | Reason |
|---|---|---|
| `Error` | none | Generic error distractor; choosing it reveals no specific belief. |
| `Nothing` | none | Catch-all distractor; choosing it reveals no specific belief. |
| `<class 'filter'> \| [4, 8]` | none | Expects the second `filter` to run over `seq` instead of the first filter's result; no listed belief. |
| `<class 'list'> \| [4, 8]` | `generators.map-returns-list` **(uncertain)** | Expects `filter` to return a list, so `type(result)` is `list`; the `[4, 8]` part is a further slip (filtering `seq` instead of `result`), which makes it close. |
| `<class 'list'> \| []` | `generators.map-returns-list` | Expects `filter` to return a list, so `type(result)` prints `<class 'list'>`; the rest is traced correctly. |
| `<class 'filter'> \| [9] \| []` | none | Invents an extra printed `[9]`; a careless trace, no listed belief. |
| `<class 'filter'> \| [9] \| [4, 8]` | none | No single wrong belief produces this output; a careless trace or guess. |
| `<class 'list'> \| [9] \| []` | `generators.map-returns-list` **(uncertain)** | Expects `filter` to return a list (`<class 'list'>`); the extra printed `[9]` is a further slip, which makes it close. |
| `<class 'filter'> \|` | none | Expects `print(list(result))` to print nothing; no listed belief. |
| `<class 'list'> \| [9] \| [4, 8]` | none | Needs the list belief plus two other slips (an extra printed `[9]` and filtering `seq`); too garbled for one misconception to explain it. |
| `<class 'list'> \|` | `generators.map-returns-list` **(uncertain)** | Expects `filter` to return a list (`<class 'list'>`); printing nothing for the second line is a further slip, which makes it close. |

### 10: `67e19688f5addb214fc6a7de`

**What it tests:** Calling a generator function runs nothing. **Topic:** generators. **Difficulty:** easy. **After contentFixes3**: these are its new options.

```python
def f(x):
    yield x+1
    print("test")
    yield x+2
g=f(9)
```

**Answer:** `Nothing`

| Wrong option | Proposed tag | Reason |
|---|---|---|
| `10 test` | none | No single wrong belief produces this output; a careless trace or guess. |
| `10 test 11` | none | No single wrong belief produces this output; a careless trace or guess. |
| `10 test 12` | `generators.call-runs-body` **(uncertain)** | Expects `g = f(9)` to run the whole body; close because it also needs the unlisted slip that yielded values are printed (the belief alone predicts only `test`). |
| `10` | none | Two possible beliefs: that calling the generator function runs it to the first `yield`, or that yields are printed; and it skips the rest of a body it supposedly runs. |
| `10 11` | none | No single wrong belief produces this output; a careless trace or guess. |
| `10 12` | none | Skips the `print` of a body it expects to run; no single listed belief. |
| `StopIteration` | none | Gap belief: Creating a generator without iterating raises `StopIteration`. |
| `10 test 11 StopIteration` | none | No single wrong belief produces this output; a careless trace or guess. |
| `10 test 12 StopIteration` | none | Needs the body to run on the call, yielded values to be printed, and the end to surface as `StopIteration`; too many unlisted slips to name one belief. |
| `<generator object at 0x100>` | none | Expects the generator object to be printed although nothing prints it; no listed belief. |
| `Error` | none | Generic error distractor; choosing it reveals no specific belief. |
| `None` | none | Expects `None` to be printed although nothing is printed; no listed belief. |

### 11: `67e2b610f5addb214fc6a7e3`

**What it tests:** list() of a generator over range(5). **Topic:** generators (also loops, functions). **Difficulty:** easy.

```python
def foo(x):
    for i in range(5):
        yield i
res = foo(8)
print(list(res))
```

**Answer:** `[0, 1, 2, 3, 4]`

| Wrong option | Proposed tag | Reason |
|---|---|---|
| `[0, 1, 2, 3, 4, 5]` | `loops.range-includes-stop` | Expects `range(5)` to include 5. |
| `[0]` | none | Gap belief: `yield` ends the function like `return`, so a generator produces only its first value. |
| `[1]` | none | No single wrong belief produces this output; a careless trace or guess. |
| `[2]` | none | No single wrong belief produces this output; a careless trace or guess. |
| `[3]` | none | No single wrong belief produces this output; a careless trace or guess. |
| `[4]` | none | Gap belief: A generator produces only its last yielded value. |
| `[5]` | none | No single wrong belief produces this output; a careless trace or guess. |
| `StopIteration` | none | Gap belief: `list()` lets the generator's `StopIteration` escape. |
| `[0, 1, 2, 3, 4, 5, StopIteration]` | `loops.range-includes-stop` **(uncertain)** | Expects `range(5)` to include 5; close because it also needs the unlisted belief that `StopIteration` ends up as a list item. |
| `[0, 1, 2, 3, 4, StopIteration]` | none | Gap belief: `StopIteration` ends up as an item of the list built from a generator. |
| `Error` | none | Generic error distractor; choosing it reveals no specific belief. |
| `Nothing` | none | Catch-all distractor; choosing it reveals no specific belief. |
| `None` | none | Expects `list(res)` to give `None`; no listed belief. |

### 12: `67e2ba44f5addb214fc6a7ed`

**What it tests:** list() of a partly consumed generator. **Topic:** generators (also lists). **Difficulty:** easy.

```python
def foo():
    yield 1
x = foo()
print(type(x).__name__)
print(next(x))
print(list(x))
```

**Answer:** `generator 1 []`

| Wrong option | Proposed tag | Reason |
|---|---|---|
| `generator 1 StopIteration` | none | Gap belief: `list()` on an exhausted generator raises `StopIteration`. |
| `generator StopIteration` | none | No single wrong belief produces this output; a careless trace or guess. |
| `generator 1 [1]` | `generators.reusable` | Expects `list(x)` to iterate the generator again from the start after `next(x)` used its only value. |
| `StopIteration` | none | No single wrong belief produces this output; a careless trace or guess. |
| `1 StopIteration` | none | No single wrong belief produces this output; a careless trace or guess. |
| `Error` | none | Generic error distractor; choosing it reveals no specific belief. |
| `Nothing` | none | Catch-all distractor; choosing it reveals no specific belief. |
| `None` | none | Expects `None` to be printed; no listed belief. |
| `Program executes infinitely.` | none | No belief predicts an endless run here. |
| `generator` | none | No single wrong belief produces this output; a careless trace or guess. |

### 13: `67e2e816f5addb214fc6a817`

**What it tests:** subclass `__init__` does not run parent `__init__`. **Topic:** inheritance. **Difficulty:** easy.

```python
class Box:
    def __init__(self):
        print("Box ")
        self.__width = 0  
    def get_width(self):
        return self.__width
    def set_width(self, w):
        self.__width = w

class Box2D(Box):
    def __init__(this):
        print("Box2D ")
        this.__height = 0 
    def get_height(this):
        return this.__height
    def set_height(this, h):
        this.__height = h

b2 = Box2D()
b2.set_width(12)
```

**Answer:** `Box2D`

| Wrong option | Proposed tag | Reason |
|---|---|---|
| `0` | none | Expects a stored value to be printed; nothing prints it, no listed belief. |
| `12` | none | Gap belief: calling a setter prints the value. |
| `Box` | none | Gap belief: the parent's `__init__` runs instead of the subclass's. |
| `Box Box2D` | `inheritance.parent-init-runs-automatically` | Expects `Box.__init__` to run automatically before `Box2D.__init__`. |
| `Error` | none | Generic error distractor (perhaps `this` instead of `self`); no specific belief. |
| `Nothing` | none | Catch-all distractor; choosing it reveals no specific belief. |

### 14: `67e2e978f5addb214fc6a819`

**What it tests:** bare `super()` calls no parent method. **Topic:** inheritance. **Difficulty:** medium.

```python
class Box:
    def __init__(self):
        print("Box ")
        self.__width = 0 
    def get_width(self):
        return self.__width
    def set_width(self, w):
        self.__width = w

class Box2D(Box):
    def __init__(this):
        print("Box2D ")
        super()
        this.__height = 0 
    def get_height(this):
        return this.__height
    def set_height(this, h):
        this.__height = h

b2 = Box2D()
b2.set_width(12)
```

**Answer:** `Box2D`

| Wrong option | Proposed tag | Reason |
|---|---|---|
| `0` | none | Expects a stored value to be printed; nothing prints it, no listed belief. |
| `12` | none | Gap belief: calling a setter prints the value. |
| `Box` | none | Gap belief: the parent's `__init__` runs instead of the subclass's. |
| `Box Box2D` | `inheritance.parent-init-runs-automatically` **(uncertain)** | Expects `Box.__init__` to run automatically before `Box2D`'s body; close because a gap belief (bare `super()` calls the parent's `__init__`) also fits if the order is slipped, since `super()` comes after the print. |
| `Error` | none | Generic error distractor (perhaps a bare `super()` or `this` thought invalid); no specific belief. |
| `Nothing` | none | Catch-all distractor; choosing it reveals no specific belief. |

### 15: `67e2eb67f5addb214fc6a81d`

**What it tests:** multilevel: no parent `__init__` calls. **Topic:** inheritance. **Difficulty:** easy.

```python
class Box:
    def __init__(self):
        print("Box ")
        self.__width = 0  
    def get_width(self):
        return self.__width
    def set_width(self, w):
        self.__width = w

class Box2D(Box):
    def __init__(this):
        print("Box2D ")
        this.__height = 0  
    def get_height(this):
        return this.__height
    def set_height(this, h):
        this.__height = h

class Box3D(Box2D):
    def __init__(self):
        print("Box3D")
        self.__depth = 0  

b3 = Box3D()
```

**Answer:** `Box3D`

| Wrong option | Proposed tag | Reason |
|---|---|---|
| `0` | none | Expects a stored value to be printed; nothing prints it, no listed belief. |
| `Box` | none | Gap belief: the base class's `__init__` runs instead of the subclass's. |
| `Box2D` | none | Gap belief: the parent's `__init__` runs instead of the subclass's. |
| `Box Box2D` | none | Omits `Box3D`, whose `__init__` is the one actually called; careless trace. |
| `Box2D Box` | none | No belief gives this order without `Box3D`; careless trace. |
| `Box2D Box2D` | none | No belief prints `Box2D` twice; careless trace. |
| `Box Box2D Box3D` | `inheritance.parent-init-runs-automatically` | Expects each `__init__` to run its parent's `__init__` automatically, base first. |
| `Box Box3D` | none | Skips `Box2D` but runs `Box`; no consistent belief. |
| `Box2D Box3D` | `inheritance.parent-init-runs-automatically` **(uncertain)** | Expects the direct parent's `__init__` to run automatically, plus the slip of not applying the same rule to `Box2D` (which would also print `Box`). |
| `Error` | none | Generic error distractor (perhaps `this` instead of `self`); no specific belief. |
| `Nothing` | none | Catch-all distractor; choosing it reveals no specific belief. |

### 16: `67e2f1c1f5addb214fc6a829`

**What it tests:** multiple inheritance, own `__init__`, no `super()`. **Topic:** inheritance (also classes). **Difficulty:** medium.

```python
class Box:
    def __init__(self):
        print("Box ")

class Box2D:
    def __init__(this):
        print("Box2D ")

class Box3D:
    def __init__(self):
        print("Box3D ")

class MagicBox(Box, Box2D, Box3D):
    def __init__(self):
        print("Magic ")

m = MagicBox()
```

**Answer:** `Magic`

| Wrong option | Proposed tag | Reason |
|---|---|---|
| `Box` | none | Gap belief: the first base's `__init__` runs instead of the subclass's. |
| `Box2D` | none | No belief picks the second base alone; careless trace. |
| `Box Box2D` | none | No belief gives this without `Magic`; careless trace. |
| `Box2D Box` | none | Careless trace. |
| `Box2D Box2D` | none | Careless trace. |
| `Box Box2D Box3D` | none | Gap belief: the base classes' `__init__` methods run instead of the subclass's. |
| `Box Box3D` | none | Careless trace. |
| `Box2D Box3D` | none | Careless trace. |
| `Box3D` | none | Gap belief: the last base's `__init__` runs instead of the subclass's. |
| `Box Magic` | `inheritance.parent-init-runs-automatically` **(uncertain)** | Expects the (first) parent's `__init__` to run automatically before `MagicBox`'s; close because it also needs the choice that only the first base runs. |
| `Box Box2D Magic` | none | Would need two of the three bases to run automatically; careless trace. |
| `Box Box2D Box3D Magic` | `inheritance.parent-init-runs-automatically` | Expects every parent's `__init__` to run automatically, in base order, before `MagicBox`'s own. |
| `Error` | none | Generic error distractor (perhaps `this` instead of `self`, or multiple inheritance thought invalid); no specific belief. |
| `Nothing` | none | Catch-all distractor; choosing it reveals no specific belief. |

### 17: `67e05fd9be7a85e233ca817b`

**What it tests:** Function mutates list argument; identity unchanged. **Topic:** mutability (also lists, functions). **Difficulty:** easy.

```python
def foo(x):
    x[0] = ['def']
    x[1] = ['abc']
    return id(x)
q = ['abc', 'def']
print(id(q) == foo(q))
```

**Answer:** `True`

| Wrong option | Proposed tag | Reason |
|---|---|---|
| `False` | `mutability.arguments-are-copied` **(uncertain)** | If the function got a copy of `q`, `id(x)` would differ and print `False`; close because the gap belief that replacing items gives the list a new `id` predicts the same option. |
| `Nothing` | none | Catch-all distractor; choosing it reveals no specific belief. |
| `Error` | none | Catch-all distractor; choosing it reveals no specific belief. |

### 18: `67e038e335e5165a41bbb396`

**What it tests:** Reading a name before its local assignment. **Topic:** scope. **Difficulty:** easy.

```python
num = 99
def foo():
    print(num, end=" | ")
    num = 64
foo()
print(num)
```

**Answer:** `Error`

| Wrong option | Proposed tag | Reason |
|---|---|---|
| `64 \| 64` | none | Expects the later `num = 64` to take effect before the `print` and to change the global; no listed belief. |
| `64 \| 99` | none | Expects the later local assignment to be visible at the `print`; an ordering slip, no listed belief. |
| `99 \| 99` | `scope.assignment-reads-global-first` | Expects `print(num)` to read the global 99 before the later local `num = 64`, instead of raising `UnboundLocalError`. |

### 19: `67e06be9be7a85e233ca818c`

**What it tests:** Comprehension variable does not leak. **Topic:** scope (also lists, strings). **Difficulty:** easy.

```python
ls = ['h', 'i']
ls = [x for x in ls if ord(x) % 2 == 0]
print(x)
```

**Answer:** `Error`

| Wrong option | Proposed tag | Reason |
|---|---|---|
| `['h', 'i']` | none | Needs `x` to survive the comprehension and also be confused with its data or result; a careless trace, no single belief predicts it. |
| `[['h', 'i'], ['h', 'i']]` | none | Needs `x` to survive the comprehension and also be confused with its data or result; a careless trace, no single belief predicts it. |
| `['h'], ['i']` | none | Needs `x` to survive the comprehension and also be confused with its data or result; a careless trace, no single belief predicts it. |
| `[True, False]` | none | Needs `x` to survive the comprehension and also be confused with its data or result; a careless trace, no single belief predicts it. |
| `[True, True]` | none | Needs `x` to survive the comprehension and also be confused with its data or result; a careless trace, no single belief predicts it. |
| `[False, False]` | none | Needs `x` to survive the comprehension and also be confused with its data or result; a careless trace, no single belief predicts it. |
| `[False, True]` | none | Needs `x` to survive the comprehension and also be confused with its data or result; a careless trace, no single belief predicts it. |
| `Nothing` | none | Catch-all distractor; choosing it reveals no specific belief. |
| `['h']` | none | Needs `x` to survive the comprehension but then to hold the filtered result (or last kept item) rather than its last value `'i'`; a second unlisted slip decides it. |
| `['i']` | `scope.loop-comprehension-scope-confusion` **(uncertain)** | Expects the comprehension's `x` to still exist with its last value `'i'` (as after a `for` loop); close because the belief predicts `i`, and this option adds a list-display slip. |
| `[104, 105]` | none | Needs `x` to survive the comprehension and also be confused with its data or result; a careless trace, no single belief predicts it. |
| `[104]` | none | Needs `x` to survive the comprehension and also be confused with its data or result; a careless trace, no single belief predicts it. |
| `[105]` | none | Needs `x` to survive the comprehension and also be confused with its data or result; a careless trace, no single belief predicts it. |

## Questions with no tag (all wrong options "none")

### classes: `67e2dd0df5addb214fc6a7fe`

**What it tests:** Class without base or __init__ given arguments. **Topic:** classes (also inheritance). **Difficulty:** easy.

```python
class Cat:
    def __init__(self, name, age):
        self.name = name
        self.age = age
    def meow(self):
        return self.name + " meow"
class SpecialCat:
    def bark(self):
        return self.name + " bark"
    
spCat = SpecialCat("Zinga", 2)
print(spCat.meow())
```

**Answer:** `TypeError: SpecialCat() takes no arguments`

| Wrong option | Proposed tag | Reason |
|---|---|---|
| `Zinga meow` | none | Gap belief: `SpecialCat` inherits from `Cat` without listing it as a base; it also ignores the `TypeError` at construction. |
| `2` | none | No single wrong belief produces this output; a careless trace or guess. |
| `Zinga bark` | none | No single wrong belief produces this output; a careless trace or guess. |
| `Zinga` | none | No single wrong belief produces this output; a careless trace or guess. |
| `meow` | none | No single wrong belief produces this output; a careless trace or guess. |
| `bark` | none | No single wrong belief produces this output; a careless trace or guess. |
| `AttributeError: 'SpecialCat' object has no attribute 'meow'` | none | Gap belief: constructing `SpecialCat("Zinga", 2)` succeeds; the decisive error is the `TypeError` at construction. |
| `AttributeError: 'SpecialCat' object has no attribute 'name'` | none | Gap belief: constructing `SpecialCat("Zinga", 2)` succeeds; the decisive error is the `TypeError` at construction. |

### classes: `67e2de4bf5addb214fc6a802`

**What it tests:** __init__ stores args; method prints them. **Topic:** classes. **Difficulty:** easy. **After contentFixes3**: these are its new options.

```python
class Test:
    def __init__(self, arg1, arg2):
        self.a1 = arg1
        self.a2 = arg2
    def print_all(self):
        print(self.a1, self.a2)
t = Test(1, 2)
t.print_all()
```

**Answer:** `1 2`

| Wrong option | Proposed tag | Reason |
|---|---|---|
| `1 1` | none | No single wrong belief produces this output; a careless trace or guess. |
| `2 2` | none | No single wrong belief produces this output; a careless trace or guess. |
| `2 1` | none | Swaps the arguments; a careless trace. |
| `TypeError: print_all() takes 0 positional arguments but 1 was given` | none | Gap belief: `self` is not counted as a parameter, so the instance cannot be passed; the opposite of `classes.self-is-optional`. |
| `AttributeError: 'Test' object has no attribute 'print_all'` | none | Invented error; `print_all` is defined. |

### classes: `67e2df85f5addb214fc6a808`

**What it tests:** Instance reads a class attribute. **Topic:** classes. **Difficulty:** easy.

```python
class Test:
    attr1 = 12
    attr2 = 'hello'
    def access(self):
        print(self.attr1)

test = Test()
test.access()
```

**Answer:** `12`

| Wrong option | Proposed tag | Reason |
|---|---|---|
| `None` | none | Gap belief: `print` inside the method shows its `None` return value. |
| `AttributeError: 'Test' object has no attribute 'attr1'` | none | Gap belief: instances cannot see class attributes. |
| `hello` | none | Prints the wrong attribute; a careless trace. |

### classes: `67e2e08bf5addb214fc6a80c`

**What it tests:** Instance attribute after self.attr += 1. **Topic:** classes (also mutability). **Difficulty:** easy.

```python
class Test:
    attr1 = 12
    attr2 = 'hello'
    def access(self):
        print(self.attr1)
        self.attr1 += 1

test = Test()
test.access()

test2 = Test()
print(test.attr1)
```

**Answer:** `12 13`

| Wrong option | Proposed tag | Reason |
|---|---|---|
| `12 12` | none | Gap belief: `self.attr1 += 1` changes nothing visible on `test`; the class-update belief would give `13` here too. |
| `hello` | none | Prints the wrong attribute; a careless trace. |
| `1 1` | none | No single wrong belief produces this output; a careless trace or guess. |
| `AttributeError: 'Test' object has no attribute 'attr1'` | none | Gap belief: instances cannot see class attributes. |
| `12 None` | none | No single wrong belief produces this output; a careless trace or guess. |

### classes: `67e2e137f5addb214fc6a80e`

**What it tests:** First method parameter need not be named self. **Topic:** classes. **Difficulty:** easy.

```python
class Test:
    attr1 = 10
    def __init__(foo):
        foo.attr2 = 20

test = Test()
print(test.attr2)
```

**Answer:** `20`

| Wrong option | Proposed tag | Reason |
|---|---|---|
| `10` | none | Prints the wrong attribute; a careless trace. |
| `None` | none | Catch-all distractor; choosing it reveals no specific belief. |
| `AttributeError: __init__ must receive a 'self' argument` | none | Gap belief: the first parameter must be named `self`; invented error message. |

### classes: `67e2e1bdf5addb214fc6a810`

**What it tests:** Instance attribute change doesn't affect other instances. **Topic:** classes. **Difficulty:** easy.

```python
class Test:
    def __init__(self):
        self.val = 20

test = Test()
test.val = 99
test2 = Test()
print(test2.val)
```

**Answer:** `20`

| Wrong option | Proposed tag | Reason |
|---|---|---|
| `99` | none | Gap belief: assigning `test.val = 99` changes `val` for every instance; not `+=` and not a class attribute, so no listed belief fits. |
| `None` | none | Catch-all distractor; choosing it reveals no specific belief. |
| `AttributeError: 'test2' object has no attribute 'val'` | none | Invented error; `test2.val` is set by `__init__`. |
| `AttributeError: 'Test' object has no attribute 'val'` | none | Invented error; `test2.val` is set by `__init__`. |

### classes: `67e4f8d6f5addb214fc6a838`

**What it tests:** Class attribute read through method. **Topic:** classes. **Difficulty:** easy.

```python
class Person:
    name = "Helen"
    def get_name(self):
        return self.name
p1 = Person()
p2 = Person()
print(p1.get_name())
```

**Answer:** `Helen`

| Wrong option | Proposed tag | Reason |
|---|---|---|
| `Error` | none | Catch-all distractor; choosing it reveals no specific belief. |
| `Nothing` | none | Catch-all distractor; choosing it reveals no specific belief. |

### classes: `67e4f9bbf5addb214fc6a83a`

**What it tests:** Instance attribute shadows class attribute. **Topic:** classes. **Difficulty:** easy.

```python
class Person:
    name = "Helen"
    def get_name(self):
        return self.name
p1 = Person()
p1.name = "Alice"
p2 = Person()
print(p1.get_name())
```

**Answer:** `Alice`

| Wrong option | Proposed tag | Reason |
|---|---|---|
| `Helen` | none | Gap belief: `self.name` in a method reads the class attribute, ignoring the instance attribute. |
| `Error` | none | Catch-all distractor; choosing it reveals no specific belief. |
| `Nothing` | none | Catch-all distractor; choosing it reveals no specific belief. |
| `None` | none | Catch-all distractor; choosing it reveals no specific belief. |

### classes: `67e4fa62f5addb214fc6a83c`

**What it tests:** Instance assignment doesn't change other instances. **Topic:** classes. **Difficulty:** easy.

```python
class Person:
    name = "Helen"
    def get_name(self):
        return self.name
p1 = Person()
p1.name = "Alice"
p2 = Person()
print(p2.get_name())
```

**Answer:** `Helen`

| Wrong option | Proposed tag | Reason |
|---|---|---|
| `Alice` | none | Gap belief: plain assignment `p1.name = "Alice"` changes the class attribute; `classes.augmented-assignment-updates-class` covers only `+=`. |
| `Error` | none | Catch-all distractor; choosing it reveals no specific belief. |
| `Nothing` | none | Catch-all distractor; choosing it reveals no specific belief. |
| `None` | none | Catch-all distractor; choosing it reveals no specific belief. |

### classes: `67e4fb8cf5addb214fc6a83e`

**What it tests:** Class attribute unchanged by instance assignments. **Topic:** classes. **Difficulty:** easy.

```python
class Person:
    name = "Helen"
    def get_name(self):
        return self.name
p1 = Person()
p1.name = "Alice"
p2 = Person()
p1.name = "Jenny"
print(Person.name)
```

**Answer:** `Helen`

| Wrong option | Proposed tag | Reason |
|---|---|---|
| `Alice` | none | Gap belief: plain assignment through an instance changes the class attribute; and it would give `Jenny`, so also a careless trace. |
| `Jenny` | none | Gap belief: plain assignment through an instance (`p1.name = ...`) changes the class attribute; not `+=`, so no listed belief. |
| `Error` | none | Catch-all distractor; choosing it reveals no specific belief. |
| `Nothing` | none | Catch-all distractor; choosing it reveals no specific belief. |
| `None` | none | Catch-all distractor; choosing it reveals no specific belief. |

### classes: `67e50530f5addb214fc6a843`

**What it tests:** __new__ returning None skips __init__. **Topic:** classes. **Difficulty:** easy.

```python
class Person:
    name = "Helen"
    def __init__(self):
        print("init")
    def __new__(orig):
        print("new")
p = Person()
```

**Answer:** `new`

| Wrong option | Proposed tag | Reason |
|---|---|---|
| `init` | none | Gap belief: `__new__` defined on the class is ignored and only `__init__` runs. |
| `new init` | none | Gap belief: `__init__` runs whatever `__new__` returns. |
| `init new` | none | Gap belief: `__init__` runs before `__new__`. |
| `Helen` | none | No single wrong belief produces this output; a careless trace or guess. |
| `Error` | none | Catch-all distractor; choosing it reveals no specific belief. |
| `Nothing` | none | Catch-all distractor; choosing it reveals no specific belief. |
| `None` | none | Gap belief: creating the object prints its `None` value; nothing prints `p`. |

### classes: `67e5066ef5addb214fc6a845`

**What it tests:** __new__ then __init__ order. **Topic:** classes (also inheritance). **Difficulty:** easy.

```python
class Person:
    name = "Helen"
    def __init__(self):
        print("init")
    def __new__(orig):
        print("new")
        return super(Person, orig).__new__(orig)
p = Person()
```

**Answer:** `new init`

| Wrong option | Proposed tag | Reason |
|---|---|---|
| `init` | none | Gap belief: `__new__` defined on the class is ignored and only `__init__` runs. |
| `new` | none | Gap belief: returning from `__new__` ends construction without `__init__`. |
| `init new` | none | Gap belief: `__init__` runs before `__new__`. |
| `Helen` | none | No single wrong belief produces this output; a careless trace or guess. |
| `Error` | none | Catch-all distractor; choosing it reveals no specific belief. |
| `Nothing` | none | Catch-all distractor; choosing it reveals no specific belief. |
| `None` | none | Catch-all distractor; choosing it reveals no specific belief. |

### dicts: `67e04ad8be7a85e233ca815d`

**What it tests:** Star-unpacking a dict passes its keys. **Topic:** dicts (also functions). **Difficulty:** easy.

```python
def func(name, age):
    print("Name:", name, end = " | ")
    print("Age:", age)
my_dict = {"name": "James", "age": 25}
func(*my_dict)
```

**Answer:** `Name: name \| Age: age`

| Wrong option | Proposed tag | Reason |
|---|---|---|
| `{'name': 'James', 'age': 25}` | none | Gap belief: `*my_dict` passes the whole dict as one argument; it would also need two parameters filled. |
| `Name: James \| Age: 25` | none | Gap belief: `*` on a dict unpacks its values (confusing `*` with `**`). |
| `James : 25` | none | No single wrong belief produces this output; a careless trace or guess. |
| `Error` | none | Catch-all distractor; choosing it reveals no specific belief. |

### dicts: `67e06cc3be7a85e233ca818e`

**What it tests:** Dict comprehension with nested loops overwrites values. **Topic:** dicts (also loops). **Difficulty:** easy.

```python
x = {x : y for x in [1, 2, 3] for y in [4, 5, 6]}
print(x)
```

**Answer:** `{1: 6, 2: 6, 3: 6}`

| Wrong option | Proposed tag | Reason |
|---|---|---|
| `Error` | none | Catch-all distractor; choosing it reveals no specific belief. |
| `Nothing` | none | Catch-all distractor; choosing it reveals no specific belief. |
| `[1, 2, 3]` | none | Gap belief: the comprehension builds a list of keys. |
| `[4, 5, 6]` | none | Gap belief: the comprehension builds a list of values. |
| `[1, 2, 3, 4, 5, 6]` | none | No single wrong belief produces this output; a careless trace or guess. |
| `[1, 2, 3] : [4, 5, 6]` | none | No single wrong belief produces this output; a careless trace or guess. |
| `["1 : 2, 3 : 4, 5 : 6"]` | none | No single wrong belief produces this output; a careless trace or guess. |

### exceptions: `67e171bdf5addb214fc6a7d3`

**What it tests:** `return` in `finally` overrides the `try` return. **Topic:** exceptions (also functions). **Difficulty:** easy.

```python
def foo():
    try:
        return 1
    finally:
        return 2
k = foo()
print(k)
```

**Answer:** `2`

| Wrong option | Proposed tag | Reason |
|---|---|---|
| `1` | none | Two beliefs predict it: `return` skipping `finally` (`exceptions.return-skips-finally`) or `finally` running but the first `return` value winning (gap belief), so not tagged. |
| `3` | none | No belief produces 3; random value. |
| `4` | none | No belief produces 4; random value. |
| `None` | none | Gap belief: a `return` inside `finally` is discarded and the function returns `None`. |
| `BaseException` | none | Invented output; nothing prints an exception class here. |
| `Nothing` | none | Catch-all distractor; choosing it reveals no specific belief. |
| `Error` | none | Generic error distractor (the snippet runs; on 3.14 it only emits a `SyntaxWarning`). |

### exceptions: `67e1724bf5addb214fc6a7d5`

**What it tests:** `finally` runs after a normal `try` block. **Topic:** exceptions. **Difficulty:** easy.

```python
def foo():
    try:
        print(1)
    finally:
        print(2)
foo()
```

**Answer:** `1 2`

| Wrong option | Proposed tag | Reason |
|---|---|---|
| `1` | none | Gap belief: `finally` runs only when an exception occurs (there is no `return` here, so `exceptions.return-skips-finally` does not apply). |
| `2` | none | Would need the `try` block to be skipped; no listed belief. |
| `3` | none | No belief produces 3; random value. |
| `2 1` | none | Gap belief: `finally` runs before the `try` block. |
| `1 2 3` | none | Invents a third print; careless trace. |
| `None` | none | Expects the function's return value to be printed; nothing prints it, no listed belief. |
| `Nothing` | none | Catch-all distractor; choosing it reveals no specific belief. |
| `Error` | none | Generic error distractor; choosing it reveals no specific belief. |
| `BaseException` | none | Invented output; nothing prints an exception class here. |

### exceptions: `67e17403f5addb214fc6a7db`

**What it tests:** failing `assert` raises `AssertionError` with message. **Topic:** exceptions (also numbers). **Difficulty:** easy.

```python
x = 15
y = 30
assert x > y, 'X too small'
print(x / y)
```

**Answer:** `Error: X too small`

| Wrong option | Proposed tag | Reason |
|---|---|---|
| `0.5` | none | Gap belief: a failing `assert` is ignored (or the condition is misread); no listed belief. |
| `X too small` | none | Gap belief: a failing `assert` prints its message and stops quietly, without an error. |
| `X too small 0.5` | none | Gap belief: `assert` only prints a warning and execution continues. |
| `X too small 2` | none | Treats `assert` as a printed warning and also computes `y / x`; no listed belief. |
| `2` | none | Computes `y / x` and ignores the assert; careless trace. |
| `Nothing` | none | Catch-all distractor; choosing it reveals no specific belief. |
| `Error: x > y` | none | Gap belief: the error message shows the failed condition rather than the given message. |
| `None` | none | Catch-all distractor; choosing it reveals no specific belief. |

### exceptions: `67e2b4aef5addb214fc6a7e1`

**What it tests:** `finally` runs, then the `NameError` propagates. **Topic:** exceptions (also functions). **Difficulty:** easy.

```python
def foo(x):
    try:
        f(x, 4)
    finally:
        print('after f')
    print('after f?')
foo(8)
```

**Answer:** `after f Error: name 'f' is not defined`

| Wrong option | Proposed tag | Reason |
|---|---|---|
| `after f after f?` | none | Gap belief: `finally` handles the exception, so execution continues after the `try` statement. |
| `after f?` | none | Ignores both the error and `finally`; no listed belief. |
| `Error: name 'f' is not defined` | none | Gap belief: `finally` does not run when an exception is raised (no `return` here, so `exceptions.return-skips-finally` does not apply). |
| `Nothing` | none | Catch-all distractor; choosing it reveals no specific belief. |
| `None` | none | Catch-all distractor; choosing it reveals no specific belief. |

### exceptions: `67e2b794f5addb214fc6a7e7`

**What it tests:** `finally` runs and execution continues after `try`. **Topic:** exceptions (also slicing, lists). **Difficulty:** easy.

```python
from typing import Iterable
def fetcher(obj: Iterable, index: int): print(obj[index])

def after(x): 
    try:
        fetcher(x, 3) 
    finally:
        print('after fetch') 
    print('after try?')

ls = [1, 2, 3, 4]
after(ls)
```

**Answer:** `4 after fetch after try?`

| Wrong option | Proposed tag | Reason |
|---|---|---|
| `4 after fetch` | none | Gap belief: code after a `try`/`finally` statement does not run. |
| `after fetch` | none | Would need `obj[3]` to print nothing and the later print to be skipped; no specific belief. |
| `after fetch after try?` | none | Treats index 3 as out of range yet expects no error; careless trace. |
| `after try?` | none | Ignores both the `fetcher` print and `finally`; no specific belief. |
| `4 after try?` | none | Gap belief: `finally` runs only when an exception occurs. |
| `Error` | none | Generic error distractor; choosing it reveals no specific belief. |
| `Nothing` | none | Catch-all distractor; choosing it reveals no specific belief. |

### functions: `67dd81ad8e2ddadc28e387f4`

**What it tests:** function attribute updated by *= 7 or //= 7. **Topic:** functions (also numbers, types). **Difficulty:** easy.

```python
def foo(num : int) -> bool:
    if isinstance(num, int):
        foo.member_data *= 7
        return True
    else:
        foo.member_data //= 7 
        return False
foo.member_data = 1 
foo(18)
print(foo.member_data, end=" | ")
foo(19.4)
print(foo.member_data, end=" | ")
foo(0)
foo(-9)
print(foo.member_data)
```

**Answer:** `7 \| 1 \| 49`

| Wrong option | Proposed tag | Reason |
|---|---|---|
| `Error` | none | Generic error distractor; choosing it reveals no specific belief (at most that functions can't carry attributes, a gap belief). |
| `126 \| 2 \| 0` | none | No single wrong belief produces this output; a careless trace or guess. |
| `126 \| 2 \| 1` | none | No single wrong belief produces this output; a careless trace or guess. |
| `126 \| 3 \| 0` | none | No single wrong belief produces this output; a careless trace or guess. |
| `7 \| 49 \| 2401` | none | Gap belief: `isinstance(19.4, int)` is True (a float counts as an int). |
| `7 \| 49 \| 343` | none | No single wrong belief produces this output; a careless trace or guess. |
| `1 \| 1 \| 7` | none | No single wrong belief produces this output; a careless trace or guess. |
| `1 \| 1 \| 49` | none | No single wrong belief produces this output; a careless trace or guess. |
| `7 \| 1 \| 7` | none | Expects one of `foo(0)` / `foo(-9)` not to multiply, but which value is treated as non-int is ambiguous; no listed belief. |
| `7 \| 1 \| 0` | none | Gap belief: `0` fails `isinstance(0, int)` (a falsy value isn't treated as an int). |
| `7 \| 1 \| 1` | none | No single wrong belief produces this output; a careless trace or guess. |

### functions: `67e03e6935e5165a41bbb3a6`

**What it tests:** rebinding a parameter doesn't affect the caller. **Topic:** functions (also scope, types). **Difficulty:** easy.

```python
def foo(num : str) -> bool:
    print(type(num), end=" | ")
    num = 99
num = 88 
foo(num)
print(num)
```

**Answer:** `<class 'int'> \| 88`

| Wrong option | Proposed tag | Reason |
|---|---|---|
| `Error` | none | Gap belief: type hints are enforced at call time, so passing an `int` for `num: str` raises. |
| `<class 'int'> \| 99` | none | Gap belief: rebinding a parameter (`num = 99`) rebinds the caller's variable. |
| `<class 'str'> \| 88` | none | Gap belief: a type hint converts the argument (`num: str` makes `88` a `str`). |
| `<class 'str'> \| 99` | none | Combines two beliefs (type hints convert, parameter rebinding reaches the caller); no single listed belief. |

### functions: `67e0477abe7a85e233ca8153`

**What it tests:** default parameter values with positional/keyword calls. **Topic:** functions. **Difficulty:** easy.

```python
def func(a, b = 4, c = 5): 
    print(a, b, c, end = " | ")
func(1, 2) 
func(7)
func(8, c = 10)
```

**Answer:** `1 2 5 \| 7 4 5 \| 8 4 10 \|`

| Wrong option | Proposed tag | Reason |
|---|---|---|
| `(1, 2) 4 5 \| 7 4 5 \| 8 0 10 \|` | none | No single wrong belief produces this output; a careless trace or guess. |
| `(1, 2) 4 5 \| 7 4 5 \| 8 4 10 \|` | none | Gap belief: extra positional arguments are packed into the first parameter as a tuple. |
| `1 2 5 \| 7 4 5 \| 8 0 10 \|` | none | Gap belief: a skipped parameter gets `0` instead of its default `4`. |
| `Error` | none | Generic error distractor; choosing it reveals no specific belief. |

### functions: `67e04817be7a85e233ca8155`

**What it tests:** keyword arguments bind by name, not position. **Topic:** functions (also lists). **Difficulty:** easy.

```python
def func(a, b, c = 5): 
    print(a, b, c, end = " | ")
func(1, c = 3, b = 2)
func(a = 7, c = 3, b = 2)
func(1, 3, 2)
func([1, 2], 8)
```

**Answer:** `1 2 3 \| 7 2 3 \| 1 3 2 \| [1, 2] 8 5 \|`

| Wrong option | Proposed tag | Reason |
|---|---|---|
| `1 3 2 \| 7 2 5 \| 1 3 2 \| [1, 2] 8 5 \|` | none | Binds keyword arguments by their position in the call rather than by name, and drops `c = 3` in the second call; no listed belief. |
| `1 3 5 \| 7 2 3 \| 1 3 2 \| 1, 2 [8, 5] \|` | none | No single wrong belief produces this output; a careless trace or guess. |
| `1 5 3 \| 7 2 5 \| 1 3 2 \| 1, 2 [8, 5] \|` | none | No single wrong belief produces this output; a careless trace or guess. |
| `Error` | none | Generic error distractor; choosing it reveals no specific belief. |

### functions: `67e04895be7a85e233ca8157`

**What it tests:** *args packs remaining positionals into a tuple. **Topic:** functions (also tuples). **Difficulty:** easy.

```python
def func(num, *args): 
    print(num, "_", args)
func(1, 2, 3, [4, 5], "Hello")
```

**Answer:** `1 _ (2, 3, [4, 5], 'Hello')`

| Wrong option | Proposed tag | Reason |
|---|---|---|
| `1 _ (2, 3)` | none | Gap belief: `*args` collects only plain scalar arguments, not lists or strings. |
| `(1, 2, 3) _ ([4, 5], 'Hello')` | none | No single wrong belief produces this output; a careless trace or guess. |
| `(1, 2) _ (3, [4, 5], 'Hello')` | none | No single wrong belief produces this output; a careless trace or guess. |
| `Error` | none | Generic error distractor; choosing it reveals no specific belief. |

### functions: `67e04b86be7a85e233ca815f`

**What it tests:** *it packs one list argument into a tuple. **Topic:** functions (also lists, slicing, tuples). **Difficulty:** easy. **After contentFixes3**: these are its new options.

```python
def func(*it, age):
    if len(it[0]) > 2:
        print(it[0][1], end = " | ")
        print(age)
my_list = ['spam', 'etc', 34]
func(my_list, age=my_list[2])
```

**Answer:** `etc \| 34`

| Wrong option | Proposed tag | Reason |
|---|---|---|
| `Error` | none | Generic error distractor (perhaps that a keyword-only `age` after `*it` is invalid); no listed belief. |
| `34` | none | No single wrong belief produces this output; a careless trace or guess. |
| `s \| 34` | none | No single wrong belief produces this output; a careless trace or guess. |
| `spam \| 34` | none | No single wrong belief produces this output; a careless trace or guess. |
| `34 \| 34` | none | No single wrong belief produces this output; a careless trace or guess. |
| `p \| 34` | none | Gap belief: `*it` receives the passed list's items (as if it were unpacked) rather than the list as one argument; running `func(*my_list, age=34)` gives this output. |

### functions: `67e04c00be7a85e233ca8161`

**What it tests:** default parameter before non-default is SyntaxError. **Topic:** functions. **Difficulty:** easy.

```python
def fun1(age=20, name):
    print(age, name)
fun1('Emma')
```

**Answer:** `Error`

| Wrong option | Proposed tag | Reason |
|---|---|---|
| `20 Emma` | none | Gap belief: a parameter with a default may precede one without, and positional arguments fill the non-default ones; the definition is a `SyntaxError`, so nothing prints. |
| `Emma 20` | none | The definition fails with `SyntaxError` before anything runs; this output shows no listed belief. |
| `20 0` | none | No single wrong belief produces this output; a careless trace or guess. |
| `20 Emma 0` | none | No single wrong belief produces this output; a careless trace or guess. |
| `20 0 Emma` | none | No single wrong belief produces this output; a careless trace or guess. |
| `20 Emma None` | none | No single wrong belief produces this output; a careless trace or guess. |
| `Emma None` | none | No single wrong belief produces this output; a careless trace or guess. |
| `Emma` | none | No single wrong belief produces this output; a careless trace or guess. |

### functions: `67e04d9ebe7a85e233ca8165`

**What it tests:** keyword-only lambda argument doubling a string. **Topic:** functions (also strings). **Difficulty:** easy. **After contentFixes3**: these are its new options.

```python
def foo(*, foo, args):
    print(foo(args))
foo(foo = lambda x: x * 2, args='spam')
```

**Answer:** `spamspam`

| Wrong option | Proposed tag | Reason |
|---|---|---|
| `Nothing` | none | Catch-all distractor; choosing it reveals no specific belief. |
| `Error` | none | Generic error distractor (perhaps that the parameter name `foo` clashes with the function name); no listed belief. |
| `spam` | none | No single wrong belief produces this output; a careless trace or guess. |
| `spam spam` | none | Gap belief: `str * 2` repeats the string separated by a space. |
| `['spam', 'spam']` | none | Gap belief: `str * 2` makes a list of two copies. |

### functions: `67e05868be7a85e233ca8168`

**What it tests:** filter keeps items whose predicate is True. **Topic:** functions (also lists, strings). **Difficulty:** easy.

```python
def fun(variable):
    letters = ['a', 'e', 'i', 'o', 'u']
    if (variable in letters):
        return True
    else:
        return False
sequence = ['g', 'e', 'e', 'k', 's', 'a', 'b', 'c']
filtered = filter(fun, sequence)
for s in filtered:
    print(s, end = " ")
```

**Answer:** `e e a`

| Wrong option | Proposed tag | Reason |
|---|---|---|
| `Error` | none | Generic error distractor; choosing it reveals no specific belief. |
| `Nothing` | none | Catch-all distractor; choosing it reveals no specific belief. |
| `e a` | none | Gap belief: `filter` drops duplicate items. |
| `geeksabc` | none | No single wrong belief produces this output; a careless trace or guess. |
| `False True True False False True False False` | none | Gap belief: `filter` yields the predicate's return values, like `map`. |
| `False True False False False True False False` | none | No single wrong belief produces this output; a careless trace or guess. |

### functions: `67e0595cbe7a85e233ca816a`

**What it tests:** chained filter over an exhausted iterator. **Topic:** functions (also generators, numbers, lists). **Difficulty:** easy.

```python
seq = [0, 1, 2, 3, 5, 8, 13]
result = filter(lambda x: x % 2 != 0, seq)
print(list(result), end = " | ")
result = filter(lambda x: x % 2 == 0, result)
print(list(result))
```

**Answer:** `[1, 3, 5, 13] \| []`

| Wrong option | Proposed tag | Reason |
|---|---|---|
| `Error` | none | Generic error distractor; choosing it reveals no specific belief. |
| `Nothing` | none | Catch-all distractor; choosing it reveals no specific belief. |
| `[0, 2, 8]` | none | No single wrong belief produces this output; a careless trace or guess. |
| `[1, 3, 5, 13]` | none | Overlooks the second `print`; a careless trace, no listed belief. |
| `[1, 3, 5, 13, 0, 2, 8]` | none | No single wrong belief produces this output; a careless trace or guess. |
| `[1, 3, 5, 13] \| [0, 2, 8]` | none | Expects the second `filter` to run over `seq` instead of `result`; `generators.reusable` doesn't predict it, since re-filtering the odd numbers would still give `[]`. |

### functions: `67e05bfebe7a85e233ca816e`

**What it tests:** map applying a list of functions. **Topic:** functions (also lists, loops). **Difficulty:** easy.

```python
def mul(x):
    return (x * x)
def add(x):
    return (x + x)
functions = [mul, add]
for i in range(5,8):
    value = list(map(lambda x: x(i), functions))
    print(value, end = " | ")
```

**Answer:** `[25, 10] \| [36, 12] \| [49, 14] \|`

| Wrong option | Proposed tag | Reason |
|---|---|---|
| `Error` | none | Generic error distractor; choosing it reveals no specific belief. |
| `Nothing` | none | Catch-all distractor; choosing it reveals no specific belief. |
| `[25, 10] \|` | none | Expects the loop to run once; no listed belief. |
| `[10, 25] \| [12, 36] \| [14, 49] \|` | none | No single wrong belief produces this output; a careless trace or guess. |
| `[25, 36, 49] \| [10, 12, 14] \|` | none | No single wrong belief produces this output; a careless trace or guess. |

### functions: `67e05dedbe7a85e233ca8174`

**What it tests:** zip and unzip with zip(*...). **Topic:** functions (also tuples, lists). **Difficulty:** medium.

```python
x = [1, 2, 3]
y = [4, 5, 6]
zipped = zip(x, y)
print(list(zipped), end = " | ")
x2, y2 = zip(*zip(x, y)) 
print(list(x2) == x and list(y2) == y)
```

**Answer:** `[(1, 4), (2, 5), (3, 6)] \| True`

| Wrong option | Proposed tag | Reason |
|---|---|---|
| `Error` | none | Generic error distractor; choosing it reveals no specific belief. |
| `Nothing` | none | Catch-all distractor; choosing it reveals no specific belief. |
| `[(1, 4), (2, 5), (3, 6)] \| True and True` | none | Expects `print` to show the `and` expression's parts; no listed belief. |
| `[(1, 4), (2, 5), (3, 6)] \| False` | none | Gap belief: `zip(*zip(x, y))` doesn't restore the original sequences (or a tuple never equals a list after `list()`); two possible beliefs. |
| `[(1, 4), (2, 5), (3, 6)] \| False and False` | none | No single wrong belief produces this output; a careless trace or guess. |
| `[(1, 2), (3, 4), (5, 6)] \| True` | none | Gap belief: `zip` pairs consecutive items of the concatenated inputs. |
| `[(1, 2), (3, 4), (5, 6)] \| False` | none | No single wrong belief produces this output; a careless trace or guess. |
| `[(1, 2), (3, 4), (5, 6)] \| True and True` | none | No single wrong belief produces this output; a careless trace or guess. |
| `[(1, 2), (3, 4), (5, 6)] \| False and False` | none | No single wrong belief produces this output; a careless trace or guess. |
| `[1, 4, 2, 5, 3, 6] \| False` | none | No single wrong belief produces this output; a careless trace or guess. |
| `[1, 4, 2, 5, 3, 6] \| True` | none | Gap belief: `zip` interleaves its inputs into a flat list. |

### functions: `67e05ec6be7a85e233ca8177`

**What it tests:** zip stops at shortest; enumerate with start. **Topic:** functions (also tuples, loops). **Difficulty:** easy. **After contentFixes3**: these are its new options.

```python
names = ("John", "Jane", "Jane", "John")
ages = (2, 4, 6)
zipped = zip(names, list(enumerate(ages, ages[1])))
for (x, y) in zipped:
    print(x, y, end = " | ")
```

**Answer:** `John (4, 2) \| Jane (5, 4) \| Jane (6, 6) \|`

| Wrong option | Proposed tag | Reason |
|---|---|---|
| `Error` | none | Generic error distractor; choosing it reveals no specific belief. |
| `Nothing` | none | Catch-all distractor; choosing it reveals no specific belief. |
| `John 2 \| Jane 4 \| Jane 6 \| John \|` | none | Combines ignoring `enumerate` with expecting `zip` to keep the extra name; no single listed belief. |
| `(John, 2) \| (Jane, 4) \| (Jane, 6) \| (John) \|` | none | No single wrong belief produces this output; a careless trace or guess. |
| `John 2 \| Jane 4 \| Jane 6 \|` | none | Ignores `enumerate` and pairs names with the ages directly; no listed belief. |
| `John (2, 4) \| Jane (4, 5) \| Jane (6, 6) \|` | none | Gap belief: `enumerate` yields `(value, index)` instead of `(index, value)`. |
| `John (4, 2) \| Jane (5, 4) \| Jane (6, 6) \| John (7, None) \|` | none | Gap belief: `zip` pads the shorter input instead of stopping at the shortest (and invents a pair `(7, None)`). |
| `John (2, 4) \| Jane (4, 5) \| Jane (6, 6) \| John (None, 7) \|` | none | Combines two gap beliefs (`enumerate` order reversed, `zip` padding); no single listed belief. |

### functions: `67e05f5abe7a85e233ca8179`

**What it tests:** len of list built from map. **Topic:** functions (also lists, types). **Difficulty:** easy.

```python
ls = [1, 2, 3]
print(len(list(map(int, ls))))
```

**Answer:** `3`

| Wrong option | Proposed tag | Reason |
|---|---|---|
| `Nothing` | none | Catch-all distractor; choosing it reveals no specific belief. |
| `Error` | none | Generic error distractor; choosing it reveals no specific belief. |
| `1` | none | Gap belief: `list(map(...))` wraps the map object as a single item. |
| `2` | none | No single wrong belief produces this output; a careless trace or guess. |
| `1 2 3` | none | Overlooks `len` and prints the items; a careless trace, no listed belief. |
| `(1, 1) (2, 2) (3, 3)` | none | No single wrong belief produces this output; a careless trace or guess. |

### functions: `67e06209be7a85e233ca8181`

**What it tests:** any() returns True for one truthy element. **Topic:** functions (also types). **Difficulty:** easy. **After contentFixes3**: these are its new options.

```python
elements = [0, '', None, [], 'Hello', 42]
result = any(elements)
print(result)
```

**Answer:** `True`

| Wrong option | Proposed tag | Reason |
|---|---|---|
| `0` | none | No single wrong belief produces this output; a careless trace or guess. |
| `42` | none | Gap belief: `any` returns a truthy element (here the last one) rather than a bool. |
| `None` | none | No single wrong belief produces this output; a careless trace or guess. |
| `'Hello'` | none | Gap belief: `any` returns the first truthy element, like an `or` chain. |
| `False` | none | Gap belief: `any` needs every element to be truthy (`any`/`all` confusion). |
| `Error` | none | Generic error distractor; choosing it reveals no specific belief. |
| `Nothing` | none | Catch-all distractor; choosing it reveals no specific belief. |
| `['Hello', 42]` | none | Gap belief: `any` filters the truthy elements. |
| `[0, '', None, [], 'Hello', 42]` | none | No single wrong belief produces this output; a careless trace or guess. |
| `[False, False, False, False, True, True]` | none | Gap belief: `any` maps `bool` over the elements. |

### functions: `67e067c7be7a85e233ca8183`

**What it tests:** keyword-only parameter passed positionally raises. **Topic:** functions (also loops). **Difficulty:** easy.

```python
def foo(size, *, flag): 
    print(size) if flag else None
foo(1024, True)
```

**Answer:** `Error`

| Wrong option | Proposed tag | Reason |
|---|---|---|
| `1024` | none | Gap belief: a keyword-only parameter (after `*`) can be passed positionally; the call raises `TypeError`, which decides the answer. |
| `None` | none | The call raises `TypeError` before the body runs; no listed belief predicts this output. |
| `True` | none | The call raises `TypeError` before the body runs; no listed belief predicts this output. |
| `False` | none | The call raises `TypeError` before the body runs; no listed belief predicts this output. |
| `Nothing` | none | Catch-all distractor; choosing it reveals no specific belief. |
| `(1024, True)` | none | No single wrong belief produces this output; a careless trace or guess. |
| `(1024, [ ], True)` | none | No single wrong belief produces this output; a careless trace or guess. |
| `1024 None` | none | The call raises `TypeError` before the body runs; no listed belief predicts this output. |

### functions: `67e06d7abe7a85e233ca8190`

**What it tests:** comprehension vs map/filter squaring evens. **Topic:** functions (also lists, loops, numbers). **Difficulty:** medium.

```python
ls = [1, 2, 3, 4, 5, 6]
res = [x ** 2 for x in ls if x % 2 == 0]
print(res) 
res = map(lambda x: x ** 2, filter(lambda x: x % 2 == 0, ls))
print(list(res))
```

**Answer:** `[4, 16, 36] [4, 16, 36]`

| Wrong option | Proposed tag | Reason |
|---|---|---|
| `[2, 4, 6] [2, 4, 6]` | none | Overlooks the squaring `x ** 2`; a careless trace, no listed belief. |
| `[True, False, True, False, True, False] [True, False, True, False, True, False]` | none | No single wrong belief produces this output; a careless trace or guess. |
| `[True, False, True, False, True, False]` | none | No single wrong belief produces this output; a careless trace or guess. |
| `[False, True, False, True, False, True] [False, True, False, True, False, True]` | none | Gap belief: a comprehension's `if` clause (and `filter`) yields the condition's value for every item. |
| `[False, True, False, True, False, True]` | none | No single wrong belief produces this output; a careless trace or guess. |
| `[1, 2, 3, 4, 5, 6]` | none | No single wrong belief produces this output; a careless trace or guess. |
| `[1, 2, 3, 4, 5, 6] [1, 2, 3, 4, 5, 6]` | none | No single wrong belief produces this output; a careless trace or guess. |
| `Error` | none | Generic error distractor; choosing it reveals no specific belief. |
| `Nothing` | none | Catch-all distractor; choosing it reveals no specific belief. |

### functions: `67e2de92f5addb214fc6a804`

**What it tests:** __init__ defaults with one positional argument. **Topic:** functions (also classes). **Difficulty:** easy. **After contentFixes3**: these are its new options.

```python
class Test:
    def __init__(self, arg1=4, arg2=5):
        self.a1 = arg1
        self.a2 = arg2
    def print_all(self):
        print(self.a1, self.a2)
t = Test(1)
t.print_all()
```

**Answer:** `1 5`

| Wrong option | Proposed tag | Reason |
|---|---|---|
| `1 1` | none | No single wrong belief produces this output; a careless trace or guess. |
| `2 2` | none | No single wrong belief produces this output; a careless trace or guess. |
| `4 5` | none | Gap belief: parameters with defaults always take their default value, ignoring the argument. |
| `4 1` | none | Gap belief: a single positional argument fills the last parameter. |
| `TypeError: print_all() takes 0 positional arguments but 1 was given` | none | This error would need `print_all` to lack `self`, but it has it; `classes.self-is-optional` doesn't predict an error here, so no listed belief. |
| `TypeError: __init__() takes 3 positional arguments but 2 was given` | none | Gap belief: parameters with defaults must still be passed. |
| `SyntaxError: non-default argument follows default argument` | none | Misreads the signature: every parameter after `self` has a default; no listed belief. |

### functions: `67e2df32f5addb214fc6a806`

**What it tests:** default parameter before non-default is SyntaxError. **Topic:** functions (also classes). **Difficulty:** easy. **After contentFixes3**: these are its new options.

```python
class Test:
    def __init__(self, arg1=4, arg2):
        self.a1 = arg1
        self.a2 = arg2
    def print_all(self):
        print(self.a1, self.a2)
t = Test(1)
t.print_all()
```

**Answer:** `Error: SyntaxError`

| Wrong option | Proposed tag | Reason |
|---|---|---|
| `1 1` | none | The definition is a `SyntaxError` before anything runs, which decides the answer; no listed belief. |
| `2 2` | none | No single wrong belief produces this output; a careless trace or guess. |
| `4 5` | none | The definition is a `SyntaxError` before anything runs, which decides the answer; no listed belief. |
| `1 5` | none | The definition is a `SyntaxError` before anything runs, which decides the answer; no listed belief. |
| `4 1` | none | Gap belief: a parameter with a default may precede one without, and the positional argument fills the non-default one; the definition is a `SyntaxError`. |
| `Error: TypeError` | none | Gap belief: the default-before-non-default problem is only detected at call time (as a missing argument), not when the definition is compiled. |

### generators: `67e06998be7a85e233ca8187`

**What it tests:** next() on a generator expression. **Topic:** generators (also strings). **Difficulty:** easy.

```python
var = (c * 4 for c in 'SPAM')
it = iter(var)
print(next(it), next(it))
```

**Answer:** `SSSS PPPP`

| Wrong option | Proposed tag | Reason |
|---|---|---|
| `Error` | none | Generic error distractor; choosing it reveals no specific belief. |
| `Nothing` | none | Catch-all distractor; choosing it reveals no specific belief. |
| `SPAM SPAM SPAM SPAM` | none | Gap belief: Iterating a string yields the whole string each time, not its characters. |
| `SSSS PPPP AAAA MMMM` | none | Expects two `next` calls to produce every value; no listed belief. |
| `<generator object at 0x10bcaf7c0>` | none | Expects the generator object itself to be printed although `next` is called; no listed belief. |

### generators: `67e2b912f5addb214fc6a7e9`

**What it tests:** Each generator call creates a fresh generator. **Topic:** generators (also loops). **Difficulty:** easy. **After contentFixes3**: these are its new options.

```python
def generator_a():
   num = 1
   while True:
       yield num

print(next(generator_a()), next(generator_a()))
```

**Answer:** `1 1`

| Wrong option | Proposed tag | Reason |
|---|---|---|
| `0 1` | none | No single wrong belief produces this output; a careless trace or guess. |
| `1 2` | none | Would need both calls to share one generator and `num` to increase, but `num` never changes; no single belief predicts it. |
| `1 0` | none | No single wrong belief produces this output; a careless trace or guess. |
| `1 None` | none | Gap belief: The second `next` call returns `None`. |
| `1 StopIteration` | none | Two possible beliefs: that the two calls share one generator, or that the loop yields only once; and the `while True` never ends anyway. |
| `StopIteration None` | none | No single wrong belief produces this output; a careless trace or guess. |
| `<generator object at 0x100>` | none | Expects `next` to return the generator object; no listed belief. |
| `<generator object at 0x100> <generator object at 0x104>` | none | Expects `next` to return the generator object; no listed belief. |
| `Error` | none | Generic error distractor; choosing it reveals no specific belief. |
| `Nothing` | none | Catch-all distractor; choosing it reveals no specific belief. |
| `None` | none | Expects `None` to be printed; no listed belief. |

### generators: `67e2b9b7f5addb214fc6a7eb`

**What it tests:** Countdown generator stops at falsy 0. **Topic:** generators (also loops, numbers). **Difficulty:** easy.

```python
def generate():
   a = 5
   while a:
       yield a
       a -= 1

for b in generate():
   print(b, end = " ")
```

**Answer:** `5 4 3 2 1`

| Wrong option | Proposed tag | Reason |
|---|---|---|
| `1 2 3 4 5` | none | No single wrong belief produces this output; a careless trace or guess. |
| `5 4 3 2 1 0` | none | Gap belief: `while a` keeps going while `a` is 0 (0 treated as true, or the condition checked after the body). |
| `0 1 2 3 4 5` | none | No single wrong belief produces this output; a careless trace or guess. |
| `Nothing` | none | Catch-all distractor; choosing it reveals no specific belief. |
| `Error` | none | Generic error distractor; choosing it reveals no specific belief. |
| `Program executes infinitely.` | none | Gap belief: `while a` on an int never becomes false. |
| `None` | none | Expects `None` to be printed; no listed belief. |
| `<generator object at 0x100>` | none | Expects the generator object to be printed although the loop iterates it; no listed belief. |
| `StopIteration None` | none | No single wrong belief produces this output; a careless trace or guess. |

### generators: `67e2d7def5addb214fc6a7f0`

**What it tests:** next() after break resumes the generator. **Topic:** generators (also loops, numbers). **Difficulty:** medium.

```python
def foo():
    for i in range(20):
        if i % 3 == 0:
            yield i
x = foo()
for i in x:
    if i >= 7:
        break
    else:
        print(i)
print(next(x))
```

**Answer:** `0 3 6 12`

| Wrong option | Proposed tag | Reason |
|---|---|---|
| `Error` | none | Generic error distractor; choosing it reveals no specific belief. |
| `Nothing` | none | Catch-all distractor; choosing it reveals no specific belief. |
| `None` | none | Expects `None` to be printed; no listed belief. |
| `Program executes infinitely.` | none | No belief predicts an endless run here. |
| `0 3 6 9 12` | none | Expects the value that triggers `break` to be printed; an ordering slip, no listed belief. |
| `9` | none | Gap belief: `break` puts the current item back, so `next` returns it again; also drops the loop's output. |
| `12` | none | Drops the loop's output; a careless trace, no listed belief. |
| `0 3 6` | none | Two possible beliefs: that `break` closes the generator, or that `next(x)` prints nothing; neither is listed. |
| `0 3 6 StopIteration` | none | Gap belief: Breaking out of a `for` loop exhausts or closes the generator. |
| `StopIteration` | none | No single wrong belief produces this output; a careless trace or guess. |
| `0 3 6 9 12 15 18` | none | Ignores the `break`; no listed belief. |
| `3 6 9 12 15 18` | none | No single wrong belief produces this output; a careless trace or guess. |

### generators: `67e2d884f5addb214fc6a7f2`

**What it tests:** Generator pauses at yield between next() calls. **Topic:** generators (also loops). **Difficulty:** easy.

```python
def foo():
    for i in range(5):
        yield i + 1
        print("Hi")
x = foo()
print(next(x))
print(next(x))
```

**Answer:** `1 Hi 2`

| Wrong option | Proposed tag | Reason |
|---|---|---|
| `1 2 Hi` | none | No single wrong belief produces this output; a careless trace or guess. |
| `1 Hi 2 Hi` | none | Gap belief: `next` runs the generator past the `yield` up to the next one before returning (code after `yield` runs before the value is used). |
| `1 Hi 2 Hi 3 Hi 4 Hi 5 Hi` | none | Gap belief: The first `next` runs the generator to the end. |
| `0 Hi 1 Hi 2 Hi 3 Hi 4 Hi` | none | Ignores the `+ 1` and runs the whole generator; no listed belief. |
| `1 Hi 2 Hi 3 Hi 4 Hi` | none | No single wrong belief produces this output; a careless trace or guess. |
| `0 Hi 1 Hi 2 Hi 3 Hi 4 Hi 5 Hi` | none | Needs `range(5)` to include 5 plus two further slips (ignoring the `+ 1` and running the whole generator on two `next` calls); too garbled for one misconception, as with the two-slip `filter` option (review change). |
| `0 Hi 1 Hi` | none | Ignores the `+ 1` and prints `Hi` before suspending; no listed belief. |
| `0 1 Hi` | none | No single wrong belief produces this output; a careless trace or guess. |
| `Hi 0 1` | none | No single wrong belief produces this output; a careless trace or guess. |
| `Hi 1 2` | none | No single wrong belief produces this output; a careless trace or guess. |
| `Error` | none | Generic error distractor; choosing it reveals no specific belief. |
| `Nothing` | none | Catch-all distractor; choosing it reveals no specific belief. |
| `None` | none | Expects `None` to be printed; no listed belief. |

### generators: `67e2d8e1f5addb214fc6a7f4`

**What it tests:** return before yield still makes a generator. **Topic:** generators (also exceptions). **Difficulty:** easy.

```python
def foo():
    return 25
    yield 1
print(next(foo()))
```

**Answer:** `StopIteration: 25`

| Wrong option | Proposed tag | Reason |
|---|---|---|
| `1` | none | Expects the unreachable `yield 1` to run; no listed belief. |
| `25` | none | Gap belief: A function whose `yield` is unreachable is a normal function, or a generator's `return` value comes out of `next`. |
| `1 25` | none | No single wrong belief produces this output; a careless trace or guess. |
| `25 1` | none | No single wrong belief produces this output; a careless trace or guess. |
| `StopIteration` | none | Gap belief: The generator's return value is not carried by `StopIteration`. |
| `StopIteration: 1` | none | No single wrong belief produces this output; a careless trace or guess. |
| `Program executes infinitely.` | none | No belief predicts an endless run here. |
| `<generator object at 0x100>` | none | Expects `next` to return the generator object; no listed belief. |
| `<generator object at 0x100> 25` | none | No single wrong belief produces this output; a careless trace or guess. |
| `Nothing` | none | Catch-all distractor; choosing it reveals no specific belief. |
| `None` | none | Expects `None` to be printed; no listed belief. |
| `Error` | none | Generic error distractor; choosing it reveals no specific belief. |

### generators: `67e2d958f5addb214fc6a7f6`

**What it tests:** next() stops at first yield; return unused. **Topic:** generators. **Difficulty:** easy.

```python
def foo():
    yield 1
    return 25
print(next(foo()))
```

**Answer:** `1`

| Wrong option | Proposed tag | Reason |
|---|---|---|
| `25` | none | Gap belief: A generator's `return` value comes out of `next` (or takes priority over `yield`). |
| `1 25` | none | Gap belief: One `next` runs the generator to the end and its return value is printed too. |
| `25 1` | none | No single wrong belief produces this output; a careless trace or guess. |
| `StopIteration` | none | No single wrong belief produces this output; a careless trace or guess. |
| `StopIteration: 1` | none | No single wrong belief produces this output; a careless trace or guess. |
| `StopIteration: 25` | none | Expects `next` to run past `yield 1` to the `return`; no listed belief. |
| `Program executes infinitely.` | none | No belief predicts an endless run here. |
| `<generator object at 0x100>` | none | Expects `next` to return the generator object; no listed belief. |
| `<generator object at 0x100> 25` | none | No single wrong belief produces this output; a careless trace or guess. |
| `Error` | none | Generic error distractor; choosing it reveals no specific belief. |
| `Nothing` | none | Catch-all distractor; choosing it reveals no specific belief. |
| `None` | none | Expects `None` to be printed; no listed belief. |

### generators: `67e2d9c2f5addb214fc6a7f8`

**What it tests:** Second next() runs to end, StopIteration. **Topic:** generators (also exceptions). **Difficulty:** easy.

```python
def foo():
    print("Before")
    yield 1
    print("After")
x = foo()
print(next(x))
print(next(x))
```

**Answer:** `Before 1 After Error: StopIteration`

| Wrong option | Proposed tag | Reason |
|---|---|---|
| `Before 1 After None` | none | Gap belief: `next` on a generator that runs off its end returns `None` instead of raising `StopIteration`. |
| `Before 1` | none | Gap belief: The second `next` does nothing once the generator has no more yields; also drops `After`. |
| `1 After` | none | No single wrong belief produces this output; a careless trace or guess. |
| `Before After` | none | No single wrong belief produces this output; a careless trace or guess. |
| `After Error: StopIteration` | none | No single wrong belief produces this output; a careless trace or guess. |
| `1` | none | No single wrong belief produces this output; a careless trace or guess. |
| `Before` | none | No single wrong belief produces this output; a careless trace or guess. |
| `After` | none | No single wrong belief produces this output; a careless trace or guess. |
| `Error: StopIteration` | none | Drops the printed output and keeps only the error; a careless trace, no listed belief. |
| `None` | none | Expects `None` to be printed; no listed belief. |
| `Nothing` | none | Catch-all distractor; choosing it reveals no specific belief. |

### inheritance: `67e2e380f5addb214fc6a812`

**What it tests:** parent instance lacks the subclass method. **Topic:** inheritance (also classes). **Difficulty:** easy.

```python
class Box:
    def __init__(self):
        self.width = 0

    def get_width(self):
        return self.width

class Box2D(Box):
    def __init__(self):
        self.height = 0

    def get_height(self):
        return self.height

b = Box()
print(b.get_height())
```

**Answer:** `Error`

| Wrong option | Proposed tag | Reason |
|---|---|---|
| `0` | none | Gap belief: a parent-class instance can use methods defined in its subclass (or confuses `Box()` with `Box2D()`). |
| `Nothing` | none | Catch-all distractor; choosing it reveals no specific belief. |

### inheritance: `67e2e4faf5addb214fc6a814`

**What it tests:** inherited setter/getter work without parent `__init__`. **Topic:** inheritance (also classes). **Difficulty:** easy.

```python
class Box:
    def __init__(self):
        self.__width = 0

    def get_width(self):
        return self.__width
    
    def set_width(self, w):
        self.__width = w

class Box2D(Box):
    def __init__(this):
        this.__height = 0

    def get_height(self):
        return self.__height
    
    def set_height(this, h):
        this.__height = h

b = Box2D()
b.set_width(12)
b.set_height(11)
print(b.get_width())
```

**Answer:** `12`

| Wrong option | Proposed tag | Reason |
|---|---|---|
| `0` | none | Would need `set_width(12)` to have no effect; no listed belief. |
| `11` | none | Gap belief: the name-mangled `__width` and `__height` are the same attribute (or a careless mix-up of getters). |
| `Error` | none | Two beliefs could explain it: using `this` instead of `self` is invalid, or the subclass can't reach the parent's private attribute; not tagged. |
| `Nothing` | none | Catch-all distractor; choosing it reveals no specific belief. |

### inheritance: `67e2ea8df5addb214fc6a81b`

**What it tests:** `super().__init__()` after the print. **Topic:** inheritance. **Difficulty:** medium.

```python
class Box:
    def __init__(self):
        print("Box")
        self.__width = 0 
    def get_width(self):
        return self.__width
    def set_width(self, w):
        self.__width = w

class Box2D(Box):
    def __init__(this):
        print("Box2D ")
        super().__init__()
        this.__height = 0 
    def get_height(this):
        return this.__height
    def set_height(this, h):
        this.__height = h

b2 = Box2D()
```

**Answer:** `Box2D Box`

| Wrong option | Proposed tag | Reason |
|---|---|---|
| `0` | none | Expects a stored value to be printed; nothing prints it, no listed belief. |
| `Box` | none | Gap belief: only the parent's `__init__` runs. |
| `Box2D` | none | Gap belief: `super().__init__()` does not call the parent's `__init__`. |
| `Box Box2D` | none | Gap belief: the parent's `__init__` always runs first, whatever the position of the `super().__init__()` call. |
| `Box2D Box2D` | none | No belief prints `Box2D` twice; careless trace. |
| `Error` | none | Generic error distractor; choosing it reveals no specific belief. |
| `Nothing` | none | Catch-all distractor; choosing it reveals no specific belief. |

### inheritance: `67e2ec29f5addb214fc6a81f`

**What it tests:** bare `super()` in a multilevel chain. **Topic:** inheritance. **Difficulty:** medium.

```python
class Box:
    def __init__(self):
        print("Box ")
        self.__width = 0  
    def get_width(self):
        return self.__width
    def set_width(self, w):
        self.__width = w

class Box2D(Box):
    def __init__(this):
        super()
        print("Box2D ")
        this.__height = 0  
    def get_height(this):
        return this.__height
    def set_height(this, h):
        this.__height = h

class Box3D(Box2D):
    def __init__(self):
        super()
        print("Box3D ")
        self.__depth = 0  

b3 = Box3D()
```

**Answer:** `Box3D`

| Wrong option | Proposed tag | Reason |
|---|---|---|
| `0` | none | Expects a stored value to be printed; nothing prints it, no listed belief. |
| `Box` | none | Gap belief: the base class's `__init__` runs instead of the subclass's. |
| `Box2D` | none | Gap belief: the parent's `__init__` runs instead of the subclass's. |
| `Box Box2D` | none | Omits `Box3D`, whose `__init__` is the one actually called; careless trace. |
| `Box2D Box` | none | No belief gives this order without `Box3D`; careless trace. |
| `Box2D Box2D` | none | No belief prints `Box2D` twice; careless trace. |
| `Box Box2D Box3D` | none | Two beliefs predict it: parent `__init__` running automatically (`inheritance.parent-init-runs-automatically`) or a bare `super()` calling the parent's `__init__` (gap belief), since each `super()` comes before the print; not tagged. |
| `Box Box3D` | none | Skips `Box2D` but runs `Box`; no consistent belief. |
| `Box2D Box3D` | none | Would need the bare `super()` in `Box3D` to call `Box2D.__init__` but not the one in `Box2D`; no consistent belief. |
| `Error` | none | Generic error distractor (perhaps a bare `super()` thought invalid); no specific belief. |
| `Nothing` | none | Catch-all distractor; choosing it reveals no specific belief. |

### inheritance: `67e2eec5f5addb214fc6a821`

**What it tests:** bare `super()` breaks the `__init__` chain. **Topic:** inheritance. **Difficulty:** medium.

```python
class Box:
    def __init__(self):
        print("Box ")

class Box2D(Box):
    def __init__(this):
        super().__init__() 
        print("Box2D ")

class Box3D(Box2D):
    def __init__(self):
        super()  
        print("Box3D ")

b3 = Box3D()
```

**Answer:** `Box3D`

| Wrong option | Proposed tag | Reason |
|---|---|---|
| `Box` | none | Gap belief: the base class's `__init__` runs instead of the subclass's. |
| `Box2D` | none | Gap belief: the parent's `__init__` runs instead of the subclass's. |
| `Box Box2D` | none | Omits `Box3D`, whose `__init__` is the one actually called; careless trace. |
| `Box2D Box` | none | Gap belief: `super().__init__()` runs after the subclass's print (call order slip). |
| `Box2D Box2D` | none | No belief prints `Box2D` twice; careless trace. |
| `Box Box2D Box3D` | none | Two beliefs predict it: a bare `super()` calling `Box2D.__init__` (gap belief) or parent `__init__` running automatically (`inheritance.parent-init-runs-automatically`); not tagged. |
| `Box Box3D` | none | Would need the bare `super()` to skip `Box2D` and reach `Box`; no listed belief. |
| `Box2D Box3D` | none | Would need `Box2D.__init__` to run but not its own `super().__init__()`; no consistent belief. |
| `Error` | none | Generic error distractor (perhaps a bare `super()` thought invalid); no specific belief. |
| `Nothing` | none | Catch-all distractor; choosing it reveals no specific belief. |

### inheritance: `67e2ef4bf5addb214fc6a823`

**What it tests:** `super().__init__()` chain through three levels. **Topic:** inheritance. **Difficulty:** medium.

```python
class Box:
    def __init__(self):
        print("Box ")

class Box2D(Box):
    def __init__(this):
        super().__init__() 
        print("Box2D ")

class Box3D(Box2D):
    def __init__(self):
        super().__init__()  
        print("Box3D ")

b3 = Box3D()
```

**Answer:** `Box Box2D Box3D`

| Wrong option | Proposed tag | Reason |
|---|---|---|
| `Box` | none | Expects only the base class's `__init__` to run; no listed belief. |
| `Box2D` | none | Expects only the middle class's `__init__` to run; no listed belief. |
| `Box Box2D` | none | Omits `Box3D`'s own print; careless trace. |
| `Box2D Box` | none | Order slip without `Box3D`; careless trace. |
| `Box2D Box2D` | none | No belief prints `Box2D` twice; careless trace. |
| `Box Box3D` | none | Gap belief: `super().__init__()` jumps straight to the base class (single inheritance, so the direct parent is also the next class in the MRO; `inheritance.super-means-parent-class` would predict the answer). |
| `Box2D Box3D` | none | Gap belief: `super().__init__()` calls only the parent and the chain stops there. |
| `Box3D` | none | Gap belief: `super().__init__()` does not call the parent's `__init__`. |
| `Error` | none | Generic error distractor (perhaps `this` instead of `self`); no specific belief. |
| `Nothing` | none | Catch-all distractor; choosing it reveals no specific belief. |

### inheritance: `67e2f0c3f5addb214fc6a825`

**What it tests:** `super().super()` raises `AttributeError`. **Topic:** inheritance (also exceptions). **Difficulty:** medium.

```python
class Box:
    def __init__(self):
        print("Box ")

class Box2D(Box):
    def __init__(this):
        print("Box2D ")

class Box3D(Box2D):
    def __init__(self):
        super().super().__init__()  
        print("Box3D ")

b3 = Box3D()
```

**Answer:** `Error`

| Wrong option | Proposed tag | Reason |
|---|---|---|
| `Box` | none | Expects `super().super()` to reach `Box` but forgets `Box3D`'s print; the decisive reason is the `AttributeError`, no listed belief predicts it. |
| `Box2D` | none | The snippet raises before printing; no listed belief predicts the absence of the error. |
| `Box Box2D` | none | The snippet raises before printing; no listed belief predicts the absence of the error. |
| `Box2D Box` | none | The snippet raises before printing; careless trace. |
| `Box2D Box2D` | none | The snippet raises before printing; careless trace. |
| `Box Box2D Box3D` | none | The snippet raises before printing; no listed belief predicts the absence of the error. |
| `Box Box3D` | none | Gap belief: `super()` calls can be chained (`super().super()`) to reach the grandparent. |
| `Box2D Box3D` | none | The snippet raises before printing; the option ignores the extra `.super()`, no listed belief. |
| `Box3D` | none | The snippet raises before printing; no listed belief predicts the absence of the error. |
| `Nothing` | none | Catch-all distractor; choosing it reveals no specific belief. |

### inheritance: `67e2f133f5addb214fc6a827`

**What it tests:** inconsistent base order makes MRO fail. **Topic:** inheritance (also exceptions). **Difficulty:** hard.

```python
class Box:
    def __init__(self):
        print("Box ")

class Box2D(Box):
    def __init__(this):
        print("Box2D ")

class Box3D(Box2D):
    def __init__(self):
        print("Box3D ")

class MagicBox(Box, Box2D, Box3D):
    def __init__(self):
        print("Magic ")

m = MagicBox()
```

**Answer:** `Error`

| Wrong option | Proposed tag | Reason |
|---|---|---|
| `Box` | none | The class statement raises `TypeError` before anything runs; no listed belief predicts this output. |
| `Box2D` | none | The class statement raises `TypeError` before anything runs; no listed belief predicts this output. |
| `Box Box2D` | none | The class statement raises `TypeError` before anything runs; no listed belief predicts this output. |
| `Box2D Box` | none | The class statement raises `TypeError` before anything runs; careless trace. |
| `Box2D Box2D` | none | The class statement raises `TypeError` before anything runs; careless trace. |
| `Box Box2D Box3D` | none | The class statement raises `TypeError` before anything runs; no listed belief predicts this output. |
| `Box Box3D` | none | The class statement raises `TypeError` before anything runs; careless trace. |
| `Box2D Box3D` | none | The class statement raises `TypeError` before anything runs; careless trace. |
| `Box3D` | none | The class statement raises `TypeError` before anything runs; careless trace. |
| `Magic` | none | Gap belief: any order of base classes is allowed (no MRO consistency check); `inheritance.mro-depth-first` would also predict no error, but so does simply not knowing the check, so not tagged. |
| `Box Magic` | none | The decisive reason is the `TypeError` from the class statement; the `__init__` beliefs this option shows don't decide the answer. |
| `Box Box2D Magic` | none | The decisive reason is the `TypeError` from the class statement; careless trace otherwise. |
| `Box Box2D Box3D Magic` | none | The decisive reason is the `TypeError` from the class statement; the automatic parent-`__init__` belief it shows doesn't decide the answer. |
| `Nothing` | none | Catch-all distractor; choosing it reveals no specific belief. |

### inheritance: `67e2f30af5addb214fc6a82b`

**What it tests:** `super().__init__()` with three independent bases. **Topic:** inheritance. **Difficulty:** medium.

```python
class Box:
    def __init__(self):
        print("Box ")

class Box2D:
    def __init__(this):
        print("Box2D ")

class Box3D:
    def __init__(self):
        print("Box3D ")

class MagicBox(Box, Box2D, Box3D):
    def __init__(self):
        super().__init__()
        print("Magic ")

m = MagicBox()
```

**Answer:** `Box Magic`

| Wrong option | Proposed tag | Reason |
|---|---|---|
| `Box` | none | Omits `MagicBox`'s own print; careless trace. |
| `Box2D` | none | Careless trace. |
| `Box Box2D` | none | Careless trace. |
| `Box2D Box` | none | Careless trace. |
| `Box2D Box2D` | none | Careless trace. |
| `Box Box2D Box3D` | none | Omits `MagicBox`'s own print; careless trace. |
| `Box Box3D` | none | Careless trace. |
| `Box2D Box3D` | none | Careless trace. |
| `Box3D` | none | Gap belief: `super()` picks the last base class. |
| `Magic` | none | Gap belief: `super().__init__()` calls nothing when there are several bases. |
| `Box Box2D Magic` | none | Careless trace (two of three bases). |
| `Box Box2D Box3D Magic` | none | Gap belief: `super().__init__()` calls every base's `__init__` (cooperative chaining assumed, though `Box.__init__` does not call `super()`). |
| `Error` | none | Generic error distractor (perhaps multiple inheritance or `super()` with several bases thought invalid); no specific belief. |
| `Nothing` | none | Catch-all distractor; choosing it reveals no specific belief. |

### inheritance: `67e2f3bff5addb214fc6a82d`

**What it tests:** `super(Box2D, self)` starts after `Box2D` in MRO. **Topic:** inheritance. **Difficulty:** hard.

```python
class Box:
    def __init__(self):
        print("Box ")

class Box2D:
    def __init__(this):
        print("Box2D ")

class Box3D:
    def __init__(self):
        print("Box3D ")

class MagicBox(Box, Box2D, Box3D):
    def __init__(self):
        super(Box2D, self).__init__()
        print("Magic ")

m = MagicBox()
```

**Answer:** `Box3D Magic`

| Wrong option | Proposed tag | Reason |
|---|---|---|
| `Box` | none | Omits `MagicBox`'s own print; careless trace. |
| `Box2D` | none | Omits `MagicBox`'s own print; careless trace. |
| `Box Box2D` | none | Careless trace. |
| `Box2D Box` | none | Careless trace. |
| `Box2D Box2D` | none | Careless trace. |
| `Box Box2D Box3D` | none | Careless trace. |
| `Box Box3D` | none | Careless trace. |
| `Box2D Box3D` | none | Omits `MagicBox`'s own print; careless trace. |
| `Box3D` | none | Omits `MagicBox`'s own print; careless trace. |
| `Magic` | none | Two beliefs predict it: `super(Box2D, self)` means `Box2D`'s own direct parent, `object` (`inheritance.super-means-parent-class`), or `super()` with arguments calls nothing (gap belief); not tagged. |
| `Box Magic` | none | Gap belief: the arguments of `super(Box2D, self)` are ignored, so it acts like `super()` and reaches the first base. |
| `Box Box2D Magic` | none | Careless trace. |
| `Box Box2D Box3D Magic` | none | Gap belief: `super(...).__init__()` calls every base's `__init__`. |
| `Box2D Box3D Magic` | none | Gap belief: `super(Box2D, self)` starts at `Box2D` itself and then continues through the rest of the MRO; `inheritance.super-means-parent-class` would predict `object` (no output), not this. |
| `Box2D Magic` | none | Gap belief: `super(Box2D, self)` starts at `Box2D` itself rather than at the class after it in the MRO. |
| `Error` | none | Generic error distractor (perhaps `super(Box2D, self)` thought invalid because `Box2D` is not a parent of `Box`); no specific belief. |
| `Nothing` | none | Catch-all distractor; choosing it reveals no specific belief. |

### inheritance: `67e2f95df5addb214fc6a830`

**What it tests:** method overriding in a subclass. **Topic:** inheritance. **Difficulty:** easy.

```python
class Dog:
    def bark(self):
        print("bark")

class Bird:
    def fly(self):
        print("fly")

class SuperDog(Dog):
    def bark(self):
        print("superbark")

sd = SuperDog()
sd.bark()
```

**Answer:** `superbark`

| Wrong option | Proposed tag | Reason |
|---|---|---|
| `bark` | none | Gap belief: the parent's method wins over the subclass's override. |
| `fly` | none | No belief calls `fly` here; careless trace. |
| `bark superbark` | none | Gap belief: an overriding method also runs the parent's method first (`inheritance.parent-init-runs-automatically` is only about `__init__`). |
| `fly superbark` | none | Careless trace. |
| `bark fly superbark` | none | Careless trace. |
| `Error` | none | Generic error distractor; choosing it reveals no specific belief. |
| `Nothing` | none | Catch-all distractor; choosing it reveals no specific belief. |

### inheritance: `67e4f3e3f5addb214fc6a834`

**What it tests:** `super().bark()` calls the parent method. **Topic:** inheritance. **Difficulty:** easy.

```python
class Dog:
    def bark(self):
        print("bark")

class Bird:
    def fly(self):
        print("fly")

class SuperDog(Dog):
    def bark(self):
        super().bark()

sd = SuperDog()
sd.bark()
```

**Answer:** `bark`

| Wrong option | Proposed tag | Reason |
|---|---|---|
| `fly` | none | No belief calls `fly` here; careless trace. |
| `bark fly` | none | Careless trace. |
| `Error` | none | Generic error distractor (perhaps `super()` without arguments thought invalid); no specific belief. |
| `Nothing` | none | Catch-all distractor; choosing it reveals no specific belief. |

### inheritance: `67e4f65ef5addb214fc6a836`

**What it tests:** override chosen regardless of type annotation. **Topic:** inheritance (also functions). **Difficulty:** hard.

```python
class Dog:
    def bark(self):
        print("bark")

class Bird:
    def fly(self):
        print("fly")

class SuperBird(Bird, Dog):
    def fly(self):
        print("superfly")
    def bark(self):
        print("barkchirk")

def make_sound(d: Dog):
    d.bark()

sd = SuperBird()
b = Bird()
d = Dog()
make_sound(sd)
```

**Answer:** `barkchirk`

| Wrong option | Proposed tag | Reason |
|---|---|---|
| `bark` | none | Gap belief: the type annotation `d: Dog` makes `d.bark()` call `Dog.bark`. |
| `fly` | none | Careless trace. |
| `superfly` | none | Careless trace (wrong method). |
| `bark superfly` | none | Careless trace. |
| `fly superfly` | none | Careless trace. |
| `bark barkchirk` | none | Gap belief: an overriding method also runs the parent's method first. |
| `fly barkchirk` | none | Careless trace. |
| `superfly barkchirk` | none | Careless trace. |
| `bark fly superfly` | none | Careless trace. |
| `bark fly barkchirk` | none | Careless trace. |
| `bark fly superfly barkchirk` | none | Gap belief: creating instances or passing one runs all their methods; careless trace. |
| `bark fly barkchirk superfly` | none | Careless trace. |
| `Error` | none | Generic error distractor (perhaps passing a `SuperBird` where `Dog` is annotated thought invalid); no specific belief. |
| `Nothing` | none | Catch-all distractor; choosing it reveals no specific belief. |

### inheritance: `67e50836f5addb214fc6a849`

**What it tests:** polymorphic overrides in a list comprehension. **Topic:** inheritance (also exceptions, lists). **Difficulty:** hard.

```python
class Shape:
    def draw(self):
        raise NotImplementedError("Subclasses must implement this method")

class Circle(Shape):
    def draw(self):
        return "Drawing a Circle"

class Square(Shape):
    def draw(self):
        return "Drawing a Square"

shapes = [Circle(), Square()]
results = [shape.draw() for shape in shapes]
print(results)
```

**Answer:** `['Drawing a Circle', 'Drawing a Square']`

| Wrong option | Proposed tag | Reason |
|---|---|---|
| `Drawing a Circle` | none | Gap belief: a list comprehension yields only its first result, or printing a list shows only one item; no listed belief. |
| `Drawing a Square` | none | Careless trace. |
| `['Drawing a Square', 'Drawing a Circle']` | none | Careless trace (reversed order). |
| `Drawing a Circle NotImplementedError: Subclasses must implement this method` | none | Gap belief: the base class's `draw` still runs (or `Square` doesn't override it); no listed belief. |
| `NotImplementedError: Subclasses must implement this method` | none | Gap belief: the base class's method runs instead of the override. |
| `Nothing` | none | Catch-all distractor; choosing it reveals no specific belief. |
| `None` | none | Catch-all distractor; choosing it reveals no specific belief. |

### inheritance: `67e508aaf5addb214fc6a84b`

**What it tests:** subclass overwrites attribute after `super().__init__()`. **Topic:** inheritance. **Difficulty:** easy. **After contentFixes3**: these are its new options.

```python
class Base:
    def __init__(self):
        self.value = "Base"

    def show(self):
        return self.value

class Derived(Base):
    def __init__(self):
        super().__init__()
        self.value = "Derived"

obj = Derived()
print(obj.show())
```

**Answer:** `Derived`

| Wrong option | Proposed tag | Reason |
|---|---|---|
| `Base` | none | Gap belief: a method defined in `Base` sees the value set in `Base.__init__`, not the instance's current value. |
| `Base Derived` | none | Gap belief: an attribute keeps both values that were assigned to it. |
| `Error` | none | Generic error distractor; choosing it reveals no specific belief. |
| `Nothing` | none | Catch-all distractor; choosing it reveals no specific belief. |

### lists: `67e06074be7a85e233ca817d`

**What it tests:** Mutable default list with nested append returning None. **Topic:** lists (also functions, mutability). **Difficulty:** easy.

```python
def foo(i, x=[]):
    x.append(x.append(i))
    return x
for i in range(3):
    y = foo(i)
print(y)
```

**Answer:** `[0, None, 1, None, 2, None]`

| Wrong option | Proposed tag | Reason |
|---|---|---|
| `[[[0]], [[[0]], [1]], [[[0]], [[[0]], [1]], [2]]]` | none | No single wrong belief produces this output; a careless trace or guess. |
| `[[0], [[0], 1], [[0], [[0], 1], 2]]` | none | No single wrong belief produces this output; a careless trace or guess. |
| `[[...], [...], [...]]` | none | Hints at a self-referencing list, but `append` returning the list (`lists.in-place-method-returns-list`) gives `[0, [...], 1, [...], 2, [...]]`, not this; no single belief. |
| `Nothing` | none | Catch-all distractor; choosing it reveals no specific belief. |
| `Error` | none | Catch-all distractor; choosing it reveals no specific belief. |

### loops: `67e068d8be7a85e233ca8185`

**What it tests:** Nested comprehension over string and its reverse. **Topic:** loops (also strings, slicing, lists). **Difficulty:** easy.

```python
message = "Hi" 
print([item1 + item2 for item1 in message for item2 in message[::-1]])
```

**Answer:** `['Hi', 'HH', 'ii', 'iH']`

| Wrong option | Proposed tag | Reason |
|---|---|---|
| `[None, 'HiiH', None, 'HiiH']` | none | No single wrong belief produces this output; a careless trace or guess. |
| `['Hi', 'Hi', 'iH', 'iH']` | none | Gap belief: the nested `for` clauses pair items in lockstep or repeat each outer item; no listed belief. |
| `['iH', 'iH']` | none | No single wrong belief produces this output; a careless trace or guess. |
| `['HiiH']` | none | No single wrong belief produces this output; a careless trace or guess. |
| `Nothing` | none | Catch-all distractor; choosing it reveals no specific belief. |
| `Error` | none | Catch-all distractor; choosing it reveals no specific belief. |

### mutability: `67dd83578e2ddadc28e387f6`

**What it tests:** Function name rebinding and `__name__` assignment. **Topic:** mutability (also functions, loops). **Difficulty:** easy.

```python
foo = False
if foo:
    def foo():
        return foo.__name__
else:
    def foo():
        print(foo.__name__)
        foo.__name__ = "main"
        return foo.__name__
print(foo())
```

**Answer:** `foo main`

| Wrong option | Proposed tag | Reason |
|---|---|---|
| `False` | none | Gap belief: the `foo = False` binding survives the `def foo()` in the `else` branch. |
| `foo` | none | Expects only the first printed line; a careless trace, no listed belief. |
| `main` | none | Expects only the returned value; a careless trace, no listed belief. |
| `True` | none | No single wrong belief produces this output; a careless trace or guess. |
| `Error` | none | Catch-all distractor; choosing it reveals no specific belief. |
| `False foo` | none | Gap belief: `foo` inside the function still refers to the boolean `False`. |
| `False main` | none | Gap belief: `foo` inside the function still refers to the boolean `False`. |
| `foo_main` | none | No single wrong belief produces this output; a careless trace or guess. |

### mutability: `67e2db24f5addb214fc6a7fa`

**What it tests:** `is` on two distinct instances. **Topic:** mutability (also classes). **Difficulty:** easy.

```python
class MyFirstClass:
    pass

a = MyFirstClass()
b = MyFirstClass()

print(a is b)
```

**Answer:** `False`

| Wrong option | Proposed tag | Reason |
|---|---|---|
| `True` | none | Two possible beliefs, so not tagged: `is` compares values (`mutability.identity-equality-confusion`) together with instances with no attributes being equal, or the gap belief that instances of one class are the same object. |
| `None` | none | Catch-all distractor; choosing it reveals no specific belief. |
| `a is b` | none | Gap belief: `print` shows the expression text; no listed belief. |
| `SyntaxError: invalid syntax` | none | Invented error; the code is valid. |

### numbers: `67e06a7abe7a85e233ca8189`

**What it tests:** Comprehension with filter and pow(0, 0). **Topic:** numbers (also lists, loops, functions). **Difficulty:** easy.

```python
ls = [pow(x, x) for x in range(5) if x % 2 == 0]
print(ls)
```

**Answer:** `[1, 4, 256]`

| Wrong option | Proposed tag | Reason |
|---|---|---|
| `Error` | none | Catch-all distractor; choosing it reveals no specific belief. |
| `[2, 4]` | none | Ignores `pow` and drops `0`; a careless trace. |
| `[0, 2, 4]` | none | Gap belief: the comprehension yields `x` rather than `pow(x, x)`. |
| `[4, 256]` | none | Drops the `x = 0` item; a careless trace. |
| `Nothing` | none | Catch-all distractor; choosing it reveals no specific belief. |
| `[0, 4, 256]` | none | Gap belief: `pow(0, 0)` is `0`. |
| `range(0, 5)` | none | Gap belief: printing the list shows the range it came from. |
| `<range object at 0x10bcaf7c0>` | none | Invented output; no listed belief. |
| `<generator object at 0x10bcaf7c0>` | none | Gap belief: a list comprehension creates a generator. |
| `[True, False, True, False, True, False]` | none | Gap belief: the comprehension yields the condition's boolean for each item; also has the wrong length. |
| `[False, False, True, False, True, False]` | none | No single wrong belief produces this output; a careless trace or guess. |

### scope: `67dd84ed8e2ddadc28e387f8`

**What it tests:** Local assignment shadows a global. **Topic:** scope. **Difficulty:** easy.

```python
num = 99
def foo():
    num = 64
    print(num, end=" | ")
foo()
print(num)
```

**Answer:** `64 \| 99`

| Wrong option | Proposed tag | Reason |
|---|---|---|
| `Error` | none | Generic error distractor; choosing it reveals no specific belief. |
| `64 \| 64` | none | Gap belief: Assigning a name inside a function rebinds the global of the same name (no `global` needed). |
| `99 \| 99` | none | Expects `print(num)` inside `foo` to see the global despite the local `num = 64` before it; no listed belief. |

### scope: `67e0396135e5165a41bbb398`

**What it tests:** global declaration, read then rebind. **Topic:** scope. **Difficulty:** easy.

```python
num = 99
def foo():
    global num
    print(num, end=" | ")
    num = 64
foo()
print(num)
```

**Answer:** `99 \| 64`

| Wrong option | Proposed tag | Reason |
|---|---|---|
| `Error` | none | Gap belief: Reading a name and then assigning it fails even with `global` declared (overgeneralized `UnboundLocalError`); not the listed direction. |
| `64 \| 64` | none | Expects the later assignment to be visible at the first `print`; an ordering slip, no listed belief. |
| `64 \| 99` | none | No single wrong belief produces this output; a careless trace or guess. |
| `99 \| 99` | none | Gap belief: Assigning a `global` name inside a function doesn't persist after the function returns. |

### scope: `67e039f735e5165a41bbb39a`

**What it tests:** Nested function reads enclosing variable (LEGB). **Topic:** scope (also functions). **Difficulty:** easy.

```python
num = 99
def foo1():
    num = 88
    def foo2(): 
        print(num, end=" | ")
    foo2() 
foo1()
print(num)
```

**Answer:** `88 \| 99`

| Wrong option | Proposed tag | Reason |
|---|---|---|
| `Error` | none | Gap belief: A nested function can't see its enclosing function's variables. |
| `Nothing` | none | Catch-all distractor; choosing it reveals no specific belief. |
| `99 \| 99` | none | Gap belief: A nested function skips the enclosing scope and reads the global. |
| `99 \| 88` | none | No single wrong belief produces this output; a careless trace or guess. |
| `88 \| 88` | none | Gap belief: Assigning a name inside a function rebinds the global of the same name (no `global` needed). |

### scope: `67e03a6c35e5165a41bbb39c`

**What it tests:** Shadowed print, default argument binds enclosing value. **Topic:** scope (also functions). **Difficulty:** easy.

```python
cout = print
print = 99
def f1(): 
    print = 88
    def f2(print=print): 
        cout(print)
    f2()
f1()
```

**Answer:** `88`

| Wrong option | Proposed tag | Reason |
|---|---|---|
| `Error` | none | Generic error distractor; it may reflect expecting `print = 99` to break `cout` too, but no listed belief. |
| `Nothing` | none | Catch-all distractor; choosing it reveals no specific belief. |
| `99` | none | Gap belief: The default `print=print` is looked up in the global scope, not the enclosing function's local `print`. |
| `True` | none | No belief produces a boolean here. |
| `False` | none | No belief produces a boolean here. |

### scope: `67e03b6f35e5165a41bbb39e`

**What it tests:** global inside nested function skips enclosing scope. **Topic:** scope (also functions). **Difficulty:** medium.

```python
num = 99
def f1(): 
    num = 88
    def f2(): 
        global num
        num = 77
        print(num, end=" | ")
    f2()
    print(num, end=" | ")
f1()
print(num)
```

**Answer:** `77 \| 88 \| 77`

| Wrong option | Proposed tag | Reason |
|---|---|---|
| `77 \| 88 \| 99` | none | Gap belief: An assignment to a `global` name inside a function doesn't persist after it returns. |
| `77 \| 77 \| 77` | none | Gap belief: `global` in a nested function also rebinds the enclosing function's variable of the same name. |
| `88 \| 88 \| 88` | none | No single wrong belief produces this output; a careless trace or guess. |
| `99 \| 88 \| 99` | none | No single wrong belief produces this output; a careless trace or guess. |
| `99 \| 88 \| 77` | none | Prints the global before the assignment that precedes it; an ordering slip, no listed belief. |
| `99 \| 99 \| 99` | none | No single wrong belief produces this output; a careless trace or guess. |
| `77 \| 77 \| 88` | none | No single wrong belief produces this output; a careless trace or guess. |
| `77 \| 77 \| 99` | none | Gap belief: `global` and `nonlocal` do the same thing (here `global num` treated as targeting `f1`'s `num`). |
| `77 \| 88 \| 88` | none | No single wrong belief produces this output; a careless trace or guess. |
| `88 \| 77 \| 77` | none | No single wrong belief produces this output; a careless trace or guess. |
| `88 \| 88 \| 77` | none | No single wrong belief produces this output; a careless trace or guess. |
| `88 \| 88 \| 99` | none | No single wrong belief produces this output; a careless trace or guess. |
| `88 \| 77 \| 99` | none | No single wrong belief produces this output; a careless trace or guess. |
| `Error` | none | Generic error distractor; choosing it reveals no specific belief. |
| `Nothing` | none | Catch-all distractor; choosing it reveals no specific belief. |

### scope: `67e03c1535e5165a41bbb3a0`

**What it tests:** nonlocal rebinds the enclosing variable. **Topic:** scope (also functions). **Difficulty:** medium.

```python
num = 99
def f1(): 
    num = 88
    def f2(): 
        nonlocal num
        num = 77
        print(num, end=" | ")
    f2()
    print(num, end=" | ")
f1()
print(num)
```

**Answer:** `77 \| 77 \| 99`

| Wrong option | Proposed tag | Reason |
|---|---|---|
| `77 \| 88 \| 99` | none | Gap belief: `nonlocal` makes a local copy, so the enclosing variable keeps its value. |
| `77 \| 77 \| 77` | none | Gap belief: `nonlocal` also rebinds the global of the same name. |
| `88 \| 88 \| 88` | none | No single wrong belief produces this output; a careless trace or guess. |
| `99 \| 88 \| 99` | none | No single wrong belief produces this output; a careless trace or guess. |
| `99 \| 88 \| 77` | none | No single wrong belief produces this output; a careless trace or guess. |
| `99 \| 99 \| 99` | none | No single wrong belief produces this output; a careless trace or guess. |
| `77 \| 77 \| 88` | none | No single wrong belief produces this output; a careless trace or guess. |
| `77 \| 88 \| 77` | none | Gap belief: `global` and `nonlocal` do the same thing (here `nonlocal num` treated as targeting the global). |
| `77 \| 88 \| 88` | none | No single wrong belief produces this output; a careless trace or guess. |
| `88 \| 77 \| 77` | none | No single wrong belief produces this output; a careless trace or guess. |
| `88 \| 88 \| 77` | none | No single wrong belief produces this output; a careless trace or guess. |
| `88 \| 88 \| 99` | none | No single wrong belief produces this output; a careless trace or guess. |
| `88 \| 77 \| 99` | none | No single wrong belief produces this output; a careless trace or guess. |
| `Error` | none | Generic error distractor; choosing it reveals no specific belief. |
| `Nothing` | none | Catch-all distractor; choosing it reveals no specific belief. |

### scope: `67e03cef35e5165a41bbb3a2`

**What it tests:** nonlocal without enclosing binding is SyntaxError. **Topic:** scope (also functions). **Difficulty:** medium.

```python
num = 99
def f1(): 
    def f2(): 
        nonlocal num
        num = 77
        print(num, end=" | ")
    f2()
    print(num, end=" | ")
f1()
print(num)
```

**Answer:** `Error`

| Wrong option | Proposed tag | Reason |
|---|---|---|
| `77 \| 77 \| 77` | none | Gap belief: `nonlocal` falls back to the global variable when no enclosing function binds the name. |
| `99 \| 99 \| 99` | none | No single wrong belief produces this output; a careless trace or guess. |
| `77 \| 77 \| 99` | none | Gap belief: `nonlocal` creates the variable in the enclosing function when it doesn't exist there. |
| `77 \| 99 \| 77` | none | No single wrong belief produces this output; a careless trace or guess. |
| `77 \| 99 \| 99` | none | Gap belief: `nonlocal` without an enclosing binding just makes a local variable. |
| `99 \| 99 \| 77` | none | No single wrong belief produces this output; a careless trace or guess. |
| `99 \| 77 \| 77` | none | No single wrong belief produces this output; a careless trace or guess. |
| `99 \| 77 \| 99` | none | No single wrong belief produces this output; a careless trace or guess. |
| `Nothing` | none | Catch-all distractor; choosing it reveals no specific belief. |

### scope: `67e03dc235e5165a41bbb3a4`

**What it tests:** global in both outer and nested functions. **Topic:** scope (also functions). **Difficulty:** medium.

```python
num = 99
def f1(): 
    global num
    num = 88
    def f2(): 
        global num
        print(num, end=" | ")
        num = 77
    f2()
    print(num, end=" | ")
f1()
print(num)
```

**Answer:** `88 \| 77 \| 77`

| Wrong option | Proposed tag | Reason |
|---|---|---|
| `77 \| 88 \| 99` | none | No single wrong belief produces this output; a careless trace or guess. |
| `77 \| 77 \| 77` | none | Expects the later `num = 77` to be visible at `f2`'s `print`; an ordering slip, no listed belief. |
| `88 \| 88 \| 88` | none | No single wrong belief produces this output; a careless trace or guess. |
| `99 \| 88 \| 99` | none | No single wrong belief produces this output; a careless trace or guess. |
| `99 \| 88 \| 77` | none | No single wrong belief produces this output; a careless trace or guess. |
| `99 \| 99 \| 99` | none | No single wrong belief produces this output; a careless trace or guess. |
| `77 \| 77 \| 88` | none | No single wrong belief produces this output; a careless trace or guess. |
| `77 \| 77 \| 99` | none | No single wrong belief produces this output; a careless trace or guess. |
| `77 \| 88 \| 77` | none | No single wrong belief produces this output; a careless trace or guess. |
| `77 \| 88 \| 88` | none | No single wrong belief produces this output; a careless trace or guess. |
| `88 \| 88 \| 77` | none | Gap belief: An outer function keeps its own snapshot of a `global` name, unaffected by a nested function's rebinding. |
| `88 \| 88 \| 99` | none | No single wrong belief produces this output; a careless trace or guess. |
| `88 \| 77 \| 99` | none | Gap belief: A function's assignment to a `global` name doesn't persist after it returns. |
| `Error` | none | Gap belief: Reading a name and then assigning it fails even with `global` declared (overgeneralized `UnboundLocalError`); not the listed direction. |
| `Nothing` | none | Catch-all distractor; choosing it reveals no specific belief. |

### scope: `67e04948be7a85e233ca8159`

**What it tests:** global name read then rebound in function. **Topic:** scope (also strings). **Difficulty:** easy.

```python
def foo():
    global st
    print(st, end=" | ")
    st = "Hello"
    print(st, end=" | ") 
st = "World" 
foo()
print(st)
```

**Answer:** `World \| Hello \| Hello`

| Wrong option | Proposed tag | Reason |
|---|---|---|
| `World \| Hello \| World` | none | Gap belief: An assignment to a `global` name inside a function doesn't persist after it returns. |
| `Hello \| Hello \| Hello` | none | Expects the later assignment to be visible at the first `print`; an ordering slip, no listed belief. |
| `World \| World \| World` | none | No single wrong belief produces this output; a careless trace or guess. |
| `Hello \| World \| World` | none | No single wrong belief produces this output; a careless trace or guess. |
| `Hello \| Hello \| World` | none | No single wrong belief produces this output; a careless trace or guess. |
| `Error` | none | Two possible beliefs: that `st` must be defined before `def foo`, or that reading then assigning fails even with `global`; neither is listed. |

### scope: `67e04a20be7a85e233ca815b`

**What it tests:** globals() rebinding a function name. **Topic:** scope (also functions, strings). **Difficulty:** easy. **After contentFixes3**: these are its new options.

```python
def foo():
    global x
    return pow(ord(x), 2)
globals()['foo'] = 25
x = " "
print(foo())
```

**Answer:** `Error`

| Wrong option | Proposed tag | Reason |
|---|---|---|
| `" "` | none | No single wrong belief produces this output; a careless trace or guess. |
| `25` | none | No single wrong belief produces this output; a careless trace or guess. |
| `625` | none | No single wrong belief produces this output; a careless trace or guess. |
| `1024` | none | Gap belief: Writing to `globals()['foo']` doesn't rebind the name `foo` (computes `ord(' ') ** 2`); the decisive reason it is wrong is that `foo` is now the int 25. |

### scope: `67e05d5bbe7a85e233ca8172`

**What it tests:** Parameter shadows global of same name. **Topic:** scope (also strings, functions). **Difficulty:** easy.

```python
message = "Welcome"
def welcome(message):
    message = message.upper() + ", Welcome to PyQuiz"
    return message
welcome("Developer")
print(message)
```

**Answer:** `Welcome`

| Wrong option | Proposed tag | Reason |
|---|---|---|
| `Error` | none | Generic error distractor; choosing it reveals no specific belief. |
| `Nothing` | none | Catch-all distractor; choosing it reveals no specific belief. |
| `DEVELOPER, Welcome to PyQuiz` | none | Two possible beliefs: that assigning the parameter `message` rebinds the global, or that the returned value is what gets printed; neither is listed. |
| `Developer, Welcome to PyQuiz` | none | No single wrong belief produces this output; a careless trace or guess. |
| `WELCOME` | none | Would need `upper()` applied to the global and the concatenation dropped; no single listed belief predicts it. |

### strings: `67e05a6dbe7a85e233ca816c`

**What it tests:** String methods and negative slice in tuple. **Topic:** strings (also slicing, tuples, functions). **Difficulty:** easy.

```python
def foo(s):
    return s.isupper(), s.upper() + " " "Hello" , s[-7::]
st = "Welcome to PyQuiz"
updated_list = map(foo, st)
print(foo(st))
```

**Answer:** `(False, 'WELCOME TO PYQUIZ Hello', ' PyQuiz')`

| Wrong option | Proposed tag | Reason |
|---|---|---|
| `Error` | none | Catch-all distractor; choosing it reveals no specific belief. |
| `Nothing` | none | Catch-all distractor; choosing it reveals no specific belief. |
| `(True, 'WELCOME TO PYQUIZ Hello', ' PyQuiz')` | none | Gap belief: `isupper()` is True when the string contains any uppercase letter. |
| `(False, 'WELCOME TO PYQUIZ Hello', 'PyQuiz')` | none | Miscounts the slice `s[-7::]`, dropping the leading space; no listed belief. |
| `(False, 'WELCOME TO PYQUIZ Hello', 'o PyQuiz')` | none | Miscounts the slice `s[-7::]`; no listed belief. |
| `<map object at 0x10bcaf7c0>` | none | Gap belief: the unused `map(foo, st)` is what gets printed; the print shows `foo(st)`, not the map. |

### types: `67e06143be7a85e233ca817f`

**What it tests:** filter with bool removes falsy values. **Topic:** types (also functions, lists). **Difficulty:** easy.

```python
l = [1, 0, 2, 0, 'hello', '', []]
print(list(filter(bool, l)))
```

**Answer:** `[1, 2, 'hello']`

| Wrong option | Proposed tag | Reason |
|---|---|---|
| `Error` | none | Catch-all distractor; choosing it reveals no specific belief. |
| `Nothing` | none | Catch-all distractor; choosing it reveals no specific belief. |
| `[1, 0, 2, 'hello', '', []]` | none | Removes only one `0`; a careless trace, no listed belief. |
| `[1, 0, 2, 0, 'hello', '', []]` | none | Gap belief: `filter(bool, ...)` keeps every element, or every element is truthy. |

