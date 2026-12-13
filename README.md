# Agent Exams

This repository powers the Agent Exams organization website, [agentexams.org](https://agentexams.org/). It introduces our projects and hosts an offline practice collection. **Professionals’ Last Exam (PLE)** is the occupational benchmark project. Its dedicated site is [pro-last-exam.com](https://pro-last-exam.com/).

**Can an AI agent do the job?** We build practice tasks that professionals can check using the same files and constraints they work with.

A buyer needs 280 labels by day five. Two orders cost $2,101 each. One gets 284 labels there on time. The other orders 318, but only 246 will arrive by the deadline. Can you spot the difference in the [supplier quotes](src/quotes.csv) and [orders](src/orders.csv)?

[Download the offline website](https://github.com/AgentExams/agentexams.org/releases/latest/download/AgentExams-Site.zip) · [Release notes](https://github.com/AgentExams/agentexams.org/releases/latest)

Extract the ZIP, keep the files together and open `index.html` in your browser.

## Explore Professionals’ Last Exam

- **22 interactive workshops** cover tasks such as comparing bids, scheduling rooms and reconciling records.
- **72 worksheet exercises** include printable briefs, XLSX workbooks and matching CSV files.
- **830 occupations** provide a map for finding the next task to write.

The 94 exercises use synthetic scenarios. They include worked examples for practice. The occupation count describes the map. The exercises are public practice material.

## Run locally

Use Python 3.11 or later. The build runs offline with the standard library.

```sh
python3 -B build.py
python3 -B build.py --verify
python3 -B -m unittest discover -s tests
python3 -m http.server 8080 --bind 127.0.0.1 --directory public
```

Open [the local site](http://127.0.0.1:8080/) and compare the three orders. For a static deployment, serve only the generated `public/` directory.

The homepage lives in `src/index.html`, `src/main.css` and `src/main.js`. The three self-contained practice applications in `src/` are edition snapshots. The builder checks the supplier arithmetic and catalog before packaging the site. It adds navigation, metadata and the [submission template](static/case-template.md).

## Appearance

Choose the display, sun or moon in the header to follow the system, use a light theme or use a dark theme. The choice stays in the browser. It applies to the homepage, practice tools, fieldbook, worksheet previews and missing-page view. Changing the theme leaves downloaded materials unchanged.

For optional browser testing, use Node with Playwright Core, Chrome and matching Firefox and WebKit builds. Run `node tests/appearance.cjs` after building. The test uses a temporary local server and blocks outside requests.

## Contribute

What would make you send a deliverable back to a colleague? Start with a decision, the files a colleague receives and one check that would catch the mistake.

[Propose a task](https://github.com/AgentExams/agentexams.org/issues/new?template=task.yml) · [Report an issue](https://github.com/AgentExams/agentexams.org/issues/new?template=correction.yml) · [Join the PLE community](https://discord.gg/zmRmuxaEAq)

Use synthetic examples in public. Keep private source files, unpublished answers and personal details out of issues. See [CONTRIBUTING.md](CONTRIBUTING.md).

## License and sources

The original website code is available under the [MIT License](LICENSE). Fonts, source datasets and third-party content retain their own terms. See [NOTICE.md](NOTICE.md).
