# Case study: an incident agent you can check

**Lumora tells website owners when something breaks, and an AI agent works out why.**

[Live site](https://lumora-analytics.vercel.app) · [Agent scores](https://lumora-analytics.vercel.app/results) · [Code](https://github.com/Ishwarsing34/Lumora)

| On 30 simulated incidents | Right cause  | Outages  | Traffic spikes and drops |
| ------------------------- | ------------ | -------- | ------------------------ |
| Script, no AI             | 18 of 30     | 15 of 17 | 3 of 13                  |
| **Agent, with memory**    | **28 of 30** | 17 of 17 | **11 of 13**             |

_Gemini 3.5 Flash-Lite, December 2026, one run per incident. About $0.004 and 19 seconds each._

## The problem

A small site owner finds out the site is down when a customer complains. An uptime alert helps, but "your site is down" doesn't say whether to call the domain registrar, the host or nobody. A traffic alert is worse: 5,000 visitors in an hour could be a newsletter, a news story or a bot.

The owner needs three things: to hear about it quickly, to know the likely cause in plain words, and to be able to tell whether that answer deserves trust.

## What I built

1. **Detect.** A Cloudflare Worker triggers a check every 5 minutes. Plain rules decide whether something is wrong.
2. **Alert.** An email goes out straight away, before any AI runs.
3. **Investigate.** A LangGraph agent uses read-only tools to look at uptime, traffic, sources and pages, and searches the owner's own notes.
4. **Verify.** Code compares the figures in each claim with the tool result it cites. Reports that fail go back to the model.
5. **Remember.** The owner writes what fixed it, and the agent can find that note next time.

Owners bring their own key for almost any model that supports tools. The full diagram is in the [README](../README.md#incident-agent).

## Decisions and trade-offs

**Rules detect, AI explains.** The script shows why: rules alone name the cause of most outages, for free. A model that decided whether to send alerts would add cost and a new way to fail. So the alert never depends on the AI, and the model is used where rules are weak, which is explaining traffic.

**RAG for text, SQL for numbers.** Past fixes and runbooks are searched by meaning. Visitor counts always come from database queries, because a similar-looking number is a wrong number.

**Meaning search alone, not hybrid.** The usual advice is to combine it with word search. On my labelled questions, that put the right note first less often, 56% against 69%, so I shipped meaning search with exact matching for error codes only.

**The agent gets very little power.** It has no database access and no write tools. It receives a signed pass that lasts 10 minutes and covers one site. Page names and referrers are written by strangers and may contain instructions, so there is little for an attacker to gain by fooling the model.

**Checks that fit a free plan.** Checking every 5 minutes kept the database awake and would have used up its free hours. Now the runs in between load each site without touching the database unless something changed. I tested this with the database frozen.

## How I measured it

The evaluation runs the real graph, prompt, tools and fact checker. Only the website and its data are simulated. Fixed rules do the scoring, not another AI, so every mark can be explained. Two incidents are traps with a misleading old note, and one can't be explained by the data at all.

- **Memory helped with fixes, not clearly with causes.** With memory the agent passed on the owner's fix in 5 of 5 cases, against 2 of 5 without. The right cause went from 27 to 28, which could be chance.
- **The checker had real work to do.** It sent back 20 unsupported statements across 60 runs.
- **Memory search** found the right note in its top four for 88% of questions worded differently from the notes. Plain word search managed 50%. This is a small set: 16 questions with a right note.

## What went wrong

- **Two misses, both stated with high confidence.** The agent took a scraper for a marketing campaign. It also named a cause for the one spike that can't be explained, where the right answer was "I don't know". Being sure and wrong is the failure I'd work on next.
- **The first scoring attempt couldn't finish.** Some investigations need more tokens a minute than the free plan of the first provider allowed. I made runs resumable, and made sure an incident cut off by a limit is never marked as the model's mistake. Then I changed provider and started again from zero, because one score must come from one model.
- **A deploy broke the incidents page.** The live database hadn't been updated with the new tables. Production deploys now run migrations first.

## What this doesn't prove

The incidents were written for this project rather than collected from real outages. There are only 30, and each ran once per setup. One small model was scored. Real sites are messier, so expect lower accuracy there. The checker compares figures, not reasoning, so a report can quote every number correctly and still blame the wrong thing.

## What I'd do next with a real customer

1. Collect their last 20 real incidents and score the agent on those before promising anything.
2. Connect deploy history, so the agent can say "this started three minutes after your last deploy".
3. Fix the overconfidence, then run each incident several times to see how steady the answers are.

## What was here before me

Lumora began as a fork of [Weblytics](https://github.com/Mihir2423/analytics) by Mihir ([@Mihir2423](https://github.com/Mihir2423)), under AGPL-3.0. It provided the starting web app: Google sign-in, projects, the tracking script, basic charts and settings. The incident agent, its memory, the monitoring and the evaluation are new, and I rebuilt the stats, security and design. I used Claude Code as a coding assistant throughout.
