# Smart Campus Room Availability Checker: code-based vs low-code

KBTU, AI-Driven Software Engineering, Practice #13 (Lesson 12). Bakir Didar, 24B031711.

The same small feature, built twice against one contract ([docs/contract.md](docs/contract.md)):
one fictional room (Seminar Room 12), two fixed bookings, a future start time and a duration, and an
Available / Unavailable / Invalid input decision with a reason code.

| Track | Where | Live demo |
|---|---|---|
| Code-based | `index.html`, `src/`, `tests/` (plain HTML + JavaScript modules, no dependencies) | GitHub Pages of this repository |
| Low-code | Appsmith Cloud (free plan); export in `lowcode/appsmith-export.json`, JS object source in `lowcode/Checker.js` | public Appsmith app |

## Code-based track
- `src/rules.js` - validation and availability rules (pure functions, `now` is passed in).
- `src/data.js` - the fictional room and bookings (frozen objects).
- `src/ui.js` - reads the form, calls the rules, writes the result with `textContent` only.
- `tests/cases.json` - shared T1-T8 inputs; `tests/rules.test.js` - 22 tests with Node's built-in test runner.

```
npm test        # node --test, needs Node 18+ and nothing else
npm start       # local static server on http://127.0.0.1:5182
```

## Low-code track (Appsmith)
- Widgets: `StartPicker` (DatePicker), `DurationInput` (Input, text), `BlockedSwitch` (Switch),
  `CheckButton` (onClick `Checker.run()`), `DecisionText`, `ReasonText`, `MessageText`, `IntegrityText`,
  `BookingsTable` (data `{{Checker.bookings}}`).
- One JS object `Checker` (about 50 lines) holds the bookings and the rule function; the platform could not express
  the overlap and validation rules with widget settings alone.
- To restore: Appsmith -> Create new -> Import -> choose `lowcode/appsmith-export.json`.

## Results
See [docs/results.md](docs/results.md): 8-case test table, comparison matrix, security checklist and recommendation.
All data is fictional. No secrets are stored in this repository or in the Appsmith app.
