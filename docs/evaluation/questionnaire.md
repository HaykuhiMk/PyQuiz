# PyQuiz — Draft Evaluation Questionnaire

> Draft for the user study described in `docs/PYQUIZ_CURRENT_SYSTEM_DESCRIPTION.md` §18.2.
> TODO(author): review every item, decide the final set, and get any approval your institution
> requires before giving this to students. No responses have been collected yet.

## Before you start (for the study coordinator)

**Purpose** (as shown to participants): This study evaluates PyQuiz, a web platform for practising
Python with quizzes. We ask how easy it is to use and how useful you find it for learning Python.
It evaluates the platform, not you: there are no right or wrong answers.

**Consent** (as shown to participants, before Part A):
- Taking part is voluntary. You can stop at any time, or skip any question, without giving a
  reason.
- The questionnaire is anonymous. We do not collect your name, email address or PyQuiz username,
  and no answer can be linked to you.
- The answers are used only in aggregate (totals, medians, groups of comments) for the evaluation
  of PyQuiz, for example in a thesis. No individual answers are reported on their own in a way
  that could identify you.
- By continuing to Part A, you agree to take part.

**Tasks** participants complete before answering:
1. Play one Classic quiz.
2. Open Study mode for a topic.
3. Complete the Daily Challenge.
4. Look at the dashboard's topic mastery.
5. Play one Blitz quiz and one Survival quiz (for C5a and C5b).

**Time needed:** about 20 minutes, the tasks included.

## Part A — About you (optional)

1. How would you describe your Python experience?
   ☐ None ☐ Beginner (under 3 months) ☐ Intermediate ☐ Advanced
2. How are you currently learning Python?
   ☐ University/school course ☐ Online course ☐ Self-taught ☐ Other: ________
3. Have you used other quiz or practice platforms for programming before? If yes, which?
   ________

## Part B — Usability (SUS-style)

The ten statements below follow the structure of the System Usability Scale (SUS), with "this
system" replaced by "PyQuiz" (Brooke, 1996). The standard scoring below assumes the items are
otherwise unchanged. TODO(author): verify each item's wording against Brooke (1996) before use.

Rate each statement: 1 = Strongly disagree, 2 = Disagree, 3 = Neutral, 4 = Agree, 5 = Strongly
agree.

| # | Statement | 1 | 2 | 3 | 4 | 5 |
|---|---|---|---|---|---|---|
| B1 | I think that I would like to use PyQuiz frequently. | ☐ | ☐ | ☐ | ☐ | ☐ |
| B2 | I found PyQuiz unnecessarily complex. | ☐ | ☐ | ☐ | ☐ | ☐ |
| B3 | I thought PyQuiz was easy to use. | ☐ | ☐ | ☐ | ☐ | ☐ |
| B4 | I think that I would need the support of a technical person to be able to use PyQuiz. | ☐ | ☐ | ☐ | ☐ | ☐ |
| B5 | I found the various functions in PyQuiz were well integrated. | ☐ | ☐ | ☐ | ☐ | ☐ |
| B6 | I thought there was too much inconsistency in PyQuiz. | ☐ | ☐ | ☐ | ☐ | ☐ |
| B7 | I would imagine that most people would learn to use PyQuiz very quickly. | ☐ | ☐ | ☐ | ☐ | ☐ |
| B8 | I found PyQuiz very cumbersome to use. | ☐ | ☐ | ☐ | ☐ | ☐ |
| B9 | I felt very confident using PyQuiz. | ☐ | ☐ | ☐ | ☐ | ☐ |
| B10 | I needed to learn a lot of things before I could get going with PyQuiz. | ☐ | ☐ | ☐ | ☐ | ☐ |

**Scoring (standard SUS method):**
1. For the odd-numbered items (B1, B3, B5, B7, B9), the contribution is the response minus 1.
2. For the even-numbered items (B2, B4, B6, B8, B10), the contribution is 5 minus the response.
3. Add the ten contributions and multiply by 2.5, giving a score from 0 to 100 per participant.
4. Report the mean (and spread) across participants; don't interpret individual item scores as
   percentages. Interpreting the mean (for example with adjective ratings) follows Bangor, Kortum
   and Miller (2008).

**References** (TODO(author): verify each against the source before citing it in the thesis):
- Brooke, J. (1996). SUS: A "quick and dirty" usability scale. In P. W. Jordan, B. Thomas, B. A.
  Weerdmeester & I. L. McClelland (Eds.), *Usability Evaluation in Industry* (pp. 189–194).
  London: Taylor & Francis.
- Bangor, A., Kortum, P. T., & Miller, J. T. (2008). An empirical evaluation of the System
  Usability Scale. *International Journal of Human–Computer Interaction, 24*(6), 574–594.

## Part C — Learning perception

Same scale: 1 = Strongly disagree … 5 = Strongly agree.

| # | Statement | 1 | 2 | 3 | 4 | 5 |
|---|---|---|---|---|---|---|
| C1 | Answering PyQuiz questions helped me notice gaps in my Python knowledge. | ☐ | ☐ | ☐ | ☐ | ☐ |
| C2 | The explanations after each question helped me understand why an answer is correct. | ☐ | ☐ | ☐ | ☐ | ☐ |
| C3 | The per-topic mastery on the dashboard showed me which topics to practise next. | ☐ | ☐ | ☐ | ☐ | ☐ |
| C4 | Study mode was useful for reviewing a topic before taking a quiz on it. | ☐ | ☐ | ☐ | ☐ | ☐ |
| C5a | Blitz mode (timed) made me recall answers more carefully than untimed practice. | ☐ | ☐ | ☐ | ☐ | ☐ |
| C5b | Survival mode made me recall answers more carefully than untimed practice. | ☐ | ☐ | ☐ | ☐ | ☐ |
| C6 | The Daily Challenge would encourage me to practise regularly. | ☐ | ☐ | ☐ | ☐ | ☐ |
| C7 | Points, streaks and achievements motivated me to keep practising. | ☐ | ☐ | ☐ | ☐ | ☐ |
| C8 | The leaderboard motivated me more than it discouraged me. | ☐ | ☐ | ☐ | ☐ | ☐ |
| C9 | I would use PyQuiz alongside a Python course. | ☐ | ☐ | ☐ | ☐ | ☐ |

## Part D — Open questions

1. What did you find most useful in PyQuiz, and why?
2. What was confusing or frustrating?
3. Which topics or kinds of questions would you like to see added?
4. Anything else you would like to tell us?

## Notes for analysis

Decided before the study, not after:
- **Participants:** a target of 15–30. TODO(author): how they are recruited.
- **Part B:** the SUS score per participant, then the mean and spread (above).
- **Part C:** reported per item (C1–C9, with C5a and C5b separately), as the median and the
  distribution of answers (how many chose 1, 2, 3, 4 and 5). The items are not combined into one
  scale.
- **Part D:** open answers grouped thematically; the themes are reported with how many answers
  fall under each. TODO(author): who does the grouping.
- **Known limitations**: self-reported perception is not a measure of learning. A learning-outcome
  claim would need a separate design (e.g. a pre/post knowledge test).
