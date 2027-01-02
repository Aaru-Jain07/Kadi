<div align="center">

<a href="https://kadi-delta.vercel.app"><img src="docs/hero.svg" width="100%" alt="Kadi: a chain of five links, the middle one broken"></a>

**Live site: https://kadi-delta.vercel.app**

<a href="https://kadi-delta.vercel.app"><img src="docs/landing.jpg" width="92%" alt="First page of Kadi: a grower beside his tomato crates"></a>

### Your tomatoes reached the mandi soft. Kadi shows which stop cost the hours, and what to do with the load now.

![Dependencies](https://img.shields.io/badge/npm%20dependencies-0-1f6f43?style=for-the-badge)
![Tests](https://img.shields.io/badge/tests-41-b8410e?style=for-the-badge)
![Crops](https://img.shields.io/badge/crops-45-b8410e?style=for-the-badge)
![Languages](https://img.shields.io/badge/languages-मराठी%20·%20हिंदी%20·%20English-e0ae4a?style=for-the-badge)
![Keys](https://img.shields.io/badge/API%20keys%20needed-0-1f6f43?style=for-the-badge)

**Team Mariners** · LOOP 2.0 · AgriTech PS 6, Post-Harvest Cold Chain Monitor

</div>

> **Made before the event.** LOOP's terms do not allow pre-existing code in the finale, so this repo is a demo of the idea. The finale build is written fresh.

---

## ⚡ 60-second summary for judges

| | |
|---|---|
| **What it is** | Kadi follows a load of fruit or vegetables from the farm to the mandi. It reads temperature and humidity, counts the selling hours left, and names the handover that cost the rest. |
| **Try it** | Open https://kadi-delta.vercel.app and press **Only looking? Open the sample loads**. No sign-up. Or press **Guided tour**, then **Play by itself**. |
| **Why we made it** | Spoilage is found only at the mandi, and by then nobody can say where the cold chain broke. The grower often carries the loss. |
| **What is different** | Blame follows the cause, not the last person holding the load. In about 400 test trips with one planted fault, Kadi named the right holder in 100%. A simple rule got 62%. |
| **Against a simple alarm** | On 400 other simulated trips Kadi caught 88% of losing loads (simple alarm 80%) and wrongly flagged 16% of good ones (simple alarm 67%). |
| **Real connections** | Open-Meteo weather for any place · NDMA SACHET official warnings · WhatsApp · Google's Gemini for open questions, when a key is added |
| **Runs on** | Any phone or laptop. Works without signal after the first visit. No hardware needed. |
| **Honest limits** | Sample trips are simulated. Real loads use a few readings by hand, so those hours are an estimate. [Full list ↓](#-what-is-real-and-what-is-not-yet) |

## ▶ Judge's 5-minute tour

1. **The film.** Scroll the first page. One tomato crate goes from Pimpalgaon to Vashi. Your cursor shows the heat.
2. **Open the sample loads.** The tomato load opens first. The chain breaks at the transfer hub.
3. **Break it yourself.** Pick **Grapes**, a load that was kept cold, and press **Cut the cooling**. Watch the chain break.
4. **Alerts.** See each time the load left its safe range, for how long and with whom. Below it, the same for air that was too dry or too damp. Then open **Set your own limits** and change them.
5. **Kadi vs simple alarm.** The same trip under both alarms, then 200 new trips run on your own machine.
6. **Handover record.** The loss shared in rupees. Change a temperature and the record shows the edit.
7. **Make a trip.** Any crop, place, date, route times and faults.
8. **Change the role** at the top. Grower, transporter, hub, mandi agent and manager each get their own first page.
9. **Two phones.** On the first page press **I am sending a load**, answer the questions and send the link to a second phone.

## 📸 Pictures

<table>
<tr><td width="50%"><img src="docs/verdict.jpg" alt="The load, and the stop that broke the chain"><br>The load, and the stop that broke the chain</td><td width="50%"><img src="docs/journey.jpg" alt="Temperature in four zones, and what to do now"><br>Temperature in four zones, and what to do now</td></tr>
<tr><td width="50%"><img src="docs/humidity.jpg" alt="Air too dry or too damp, and who held the load"><br>Air too dry or too damp, and who held the load</td><td width="50%"><img src="docs/record.jpg" alt="The loss shared, and the sealed handover record"><br>The loss shared, and the sealed handover record</td></tr>
<tr><td width="50%"><img src="docs/duel.jpg" alt="The same trip under a simple alarm and under Kadi"><br>The same trip under a simple alarm and under Kadi</td><td width="50%"><img src="docs/plan.jpg" alt="When should this load leave?"><br>When should this load leave?</td></tr>
<tr><td width="50%"><img src="docs/fleet.jpg" alt="Where the chain breaks most, over all loads"><br>Where the chain breaks most, over all loads</td><td width="50%"><img src="docs/hub.jpg" alt="Hub: which load to send out first"><br>Hub: which load to send out first</td></tr>
<tr><td width="50%"><img src="docs/trace.jpg" alt="What the buyer sees after scanning the QR label"><br>What the buyer sees after scanning the QR label</td><td width="50%"><img src="docs/film.jpg" alt="The film on the first page"><br>The film on the first page</td></tr>
</table>

![Phone screens: choose a crop, give the temperature, mark spoilt crates, and the plan](docs/easy.jpg)

## 🎯 What PS 6 asks for, and where it is

| Asked | Where to see it | Code |
|---|---|---|
| Simulated sensors, no hardware | **Make a trip** | `engine/sim.js` |
| Read time-series temperature and humidity per batch | **Alerts**, or your own CSV | `engine/ingest.js`, `POST /api/analyse` |
| Flag readings outside the safe range, with duration | **Alerts**, with a CSV download | `alertLog()`, `airSpells()` in `engine/air.js` |
| **Thresholds configurable per crop** | **Alerts → Set your own limits** | `limitsOf()`, or `limits` in the API |
| Spoilage-risk score and batch journey | Risk card, chain, chart and heatmap | `engine/analyse.js` |
| Batch look-up by QR | QR label and public trace page | `trace.html` |
| Remaining shelf life with crop decay models | **Hours left**, 45 crops plus any you describe | `engine/shelf.js` |
| Anomaly detection | Jumps, stuck probes and gaps are set aside | `trust()` |
| Accountability at each handover | Broken link, loss sharing | `accountability()`, `settle()` |
| Comparison with a simple threshold rule | **Kadi vs simple alarm** | `engine/benchmark.js` |
| Python backend with time-series storage | **Not in this demo.** It runs on Node and in the browser, and stores no readings. Planned for the finale | |

**Your own limits** change what gets flagged, on the chart and in the alerts. They never change the hours left or the blame, so nobody can set a loose limit to hide a loss. They are saved for each crop on that device.

## 🧰 What it does

| Who | First page | Also gets |
|---|---|---|
| 👨‍🌾 **Grower** | Is my load safe, and what should I do? | Loss sharing, best time to leave, money check, letter |
| 🚚 **Transporter** | Is the load fine right now? | Alerts, own readings, signed handover |
| 🏭 **Hub or cold store** | Which load goes out first? | Handover record, alerts |
| 🏪 **Mandi agent** | What is arriving, and how long will it last? | Record, count of spoilt crates |
| 📊 **Cold chain manager** | The whole load | All loads, tests, planning, make a trip |

| Page | What it does |
|---|---|
| 🏠 **Today** | Hours left, and a plan that ticks itself and opens the next step |
| 📦 **Loads** | Chain, chart, heatmap, alerts, blame and loss sharing |
| 🌡️ **Heat** | Seven days for any place, the coolest hours to travel, a district map for every state, official warnings |
| 💰 **Money** | Five questions that show what could stop the payment, the law in short, a letter, and follow-up dates |
| 📄 **Papers**, ❓ **Questions**, ⚖️ **Rules** | What to keep, 14 answers read aloud, and every rule with its source |

**Barfi**, the helper robot, asks each question aloud and a small hand shows where to press. **Ctrl K** finds any load, page or question.

### Where heatmaps are used, and why
| Heatmap | Question it answers |
|---|---|
| Zone by time (Journey) | Where in the truck did it get warm, and when? |
| Start time by hub wait (Plan a trip) | When should this load leave, and how long may the hub hold it? |
| Load by stage (All loads) | Which stage should we fix first? |

## 💡 The idea that is ours

Fruit stays warm for hours after a bad stop. A simple rule then blames the next truck, because the load was hot while that truck had it.

Kadi takes away one holder's extra heat, lets the leftover heat fade the way fruit cools, replays the trip and counts the hours that come back. In the main sample the crates stand nearly nine hours on a hot dock. Good handling there would have kept the risk under 10%. As it went, the load arrives with a 59% chance of not lasting long enough to sell.

We planted faults in about 400 simulated trips for each row, so the true answer was known (`engine/blametest.js`).

| Holder who cost the most | Kadi | Simple rule |
|---|---|---|
| One fault | 100% | 62% |
| Two faults | 98% | 78% |
| Two faults, fruit warms 1.6 times slower than Kadi assumes | 95% | 69% |
| Two faults, fruit warms in 0.6 of the time Kadi assumes | 93% | 83% |

These trips have a sensor reading every five minutes. Real loads with a few hand readings are less certain.

For loads passed by hand, the name also follows the cause: someone who takes a hot load and cools it is not named for the heat (`cause()` in `engine/passport.js`). If a handover was skipped, Kadi names nobody. Time a load waits at the farm is shown but never blamed or charged to anyone.

## 🏗️ Architecture

```mermaid
flowchart LR
  subgraph IN[Readings]
    S[Simulated sensors] 
    C[Your CSV]
    H[Readings by hand]
  end
  subgraph ENG[Engine, plain JavaScript]
    T[Set bad readings aside] --> R[Limits for this crop] --> F[Flags with duration]
    T --> D[Hours used, hours left, risk]
    D --> B[Who cost the hours]
  end
  subgraph OUT[Screens]
    U[App, one first page per role]
    Q[QR trace page]
    P[Sealed link between phones]
  end
  S --> T
  C --> T
  H --> P
  F --> U
  D --> U
  B --> U
  B --> Q
  W[Open-Meteo weather] --> S
```

The same engine files run in the browser, in the API and in the tests, so every screen gives the same number.

### How a reading becomes an answer
```mermaid
flowchart LR
  A[Readings every 5 min] --> B[Set bad readings aside]
  B --> C[Hours spent, per zone]
  C --> D[Forecast to the mandi]
  D --> E[Risk and hours left on the stall]
  C --> F[Remove one holder's heat, replay]
  F --> G[Hours each holder cost]
  E --> H[Carry on, sell nearer, or cool first]
  G --> I[Sealed handover record]
```

### One load, three phones
```mermaid
sequenceDiagram
  participant G as Grower
  participant D as Driver
  participant A as Mandi agent
  G->>G: crop, weight, time, place, temperature, 2 photos, seal
  G->>D: link on WhatsApp, or a 12-letter code
  D->>D: check the seal, own reading, spoilt crates, 6 checks, sign
  D->>A: the same link, now longer
  A->>A: check, count, sign
  A->>G: result, hours left, who lost them
  G->>G: money check, letter, follow up until paid
```
- **The link holds the whole record**, so it needs no server. Every entry carries the fingerprint of the one before it. If one entry is changed, the link is refused. Someone could still rebuild the whole record, so every person gets a short seal number to compare, and the grower's phone refuses a record that does not match its own.
- **No name without a signature.** Each person who receives a load says whether it came straight from the last holder. If not, Kadi says nobody signed for that gap and names no one.
- **The code also carries photos.** The phone locks everything first (AES-256). The server never gets the code, and keeps locked text for 60 days.
- It works without signal after the first visit.

### The life of a load
```mermaid
stateDiagram-v2
  [*] --> Sealed: grower seals crop, weight, photos
  Sealed --> OnTheWay: driver checks and signs
  OnTheWay --> AtHub: hub checks and signs
  AtHub --> OnTheWay: next driver signs
  OnTheWay --> Received: agent counts and signs
  Received --> Claim: loss found
  Received --> Paid: money reached
  Claim --> Paid: letter and follow-up
  Paid --> [*]
```

### When should it raise an alarm?
```mermaid
flowchart TD
  A[Reading outside the limit] --> B{Is the sensor believable?}
  B -- no --> C[Ignore it and write it down]
  B -- yes --> D{Normal warm stop, like the field?}
  D -- yes --> E[List it in grey]
  D -- no --> F{Will the load still last long enough to sell?}
  F -- yes --> G[List it, stay quiet]
  F -- no --> H[Raise the alarm and name the best next step]
```

## 📊 Test result

400 simulated trips that were not used for tuning (`npm test` repeats this exactly).

| | Kadi | Simple alarm* |
|---|---|---|
| Losing loads caught | 88% | 80% |
| Good loads flagged by mistake | 16% | 67% |
| Median warning before arrival | 7.8 h | 3.3 h |

\* Alarm after 5 hours in a row outside range: on the tuning trips, the delay that caught about as many losses as Kadi. Shorter delays go off on nearly every trip.

## 🌐 Live connections

| Source | Used for | If it does not answer |
|---|---|---|
| [Open-Meteo](https://open-meteo.com) | Weather on the Heat page and for trips you make. No key | The page says so. Sample loads still work |
| [NDMA SACHET](https://sachet.ndma.gov.in) | Official warnings | The list says it could not load |
| WhatsApp | Sending the link to the next person | Copy the link by hand |
| Upstash Redis (optional) | 12-letter codes that also carry locked photos | The code is hidden, the link does the job |
| Google Gemini (optional) | Barfi's open questions | Barfi answers from the load, crop data, sums and Wikipedia |

## 🚀 Run it

```
python dev_server.py      # or: npm start
npm test                  # 41 checks
```
Open http://localhost:8000. Nothing to install, and every monitoring feature works without a key. For Vercel, import the repo and deploy as it is.

<details><summary><b>Optional keys</b></summary>

#### Turn on codes with photos (optional)
In Vercel open Storage, add **Upstash for Redis**, connect it to this project and redeploy. Until then the code is hidden and the link does the job.
To try two phones on one laptop: `KADI_STORE=memory npm start`.

#### Let Barfi answer any question (optional)
Make a key in Google AI Studio, then add it in Vercel under Settings, Environment Variables as `GEMINI_API_KEY`, and redeploy. The key stays on the server (`ask.js`).
Without a key Barfi still answers about loads, crop storage and sums, and looks up the rest on Wikipedia.
Optional: `GEMINI_MODEL` picks the model, `ASK_DAILY_CAP` limits questions a day per running server (800 if not set). For a hard limit, set a quota on the key itself.

</details>

<details><summary><b>API</b></summary>

`GET /api/batches` · `GET /api/batches/KD-2417?hour=15` · `GET /api/crops` · `GET /api/benchmark?n=100` · `POST /api/analyse {crop, csv}` · `POST /api/simulate {crop, faults}` · `POST /api/ask {q}`. `GET·POST /api/pass` carries locked loads, `GET /api/alerts` reads the SACHET feed. Apart from locked loads sent by code, we store nothing. Open questions go to Google's Gemini when a key is set.

Set limits for one batch: `POST /api/analyse {"crop":"tomato","csv":"...","limits":{"temp":[8,14],"rh":[85,95]}}`. The answer has `limits` and a `humidity` list.

</details>

## ✅ What is real, and what is not yet

| | |
|---|---|
| Simulated | Every sample trip, temperature, humidity, person and holder |
| From a source | Storage temperature, humidity and days: [FAO Table 5](https://www.fao.org/4/y4893e/y4893e06.htm). Tomato loss 11.61%: [WRI India citing NABCONS 2022](https://wri-india.org/node/45201) |
| Our working values | The benchmark uses the first 9 crops. The other 36 take storage data from the same FAO table and the rest from us. |
| Also ours | How fast each crop ages with heat (Q10), chilling points, hours needed on the stall, prices, transport cost |
| Law and subsidy | [Rule 20, Maharashtra market rules](https://future.indiankanoon.org/doc/82456697/), [Section 16, Carriage by Road Act](https://lawgist.in/carriage-by-road-act/16), [PIB on cold storage subsidy](https://pib.gov.in/PressReleasePage.aspx?PRID=2146934). Checked 29 December 2026. We are students, not lawyers |
| Seal | Shows a single entry was not changed after sealing. A record rebuilt from the start is only caught by comparing seal numbers, or by a phone that already holds the original. It cannot stop someone typing a false number the first time |
| Not proven yet | No sign-in, so a holder's name is only what they typed. Real trucks. The test trips use the same kind of decay formula as Kadi, so real results will be worse. Hindi, Marathi and the 13 alert languages need a native speaker's check |
| Needs internet | Weather (Open-Meteo, no key), official warnings (NDMA SACHET), codes, and Barfi's open questions |
| Pictures | Rendered by us in Blender. The people are 3D models, not photographs of real people. See `THIRD_PARTY.md` |

## 🤖 How AI was used

| | |
|---|---|
| **While building** | Claude (Anthropic) wrote much of the code and helped check rules and sources. Our team chose the problem and directed the features. |
| **Inside Kadi** | No AI decides the risk, the hours or the blame. They come from formulas you can read in `public/engine` and repeat with `npm test`. |
| **Barfi** | Answers about your load come from the engine. Open questions go to Google's Gemini only if a key is set, and the key stays on the server. |
| **Pictures** | Modelled and rendered in Blender, not made by an image generator. |
| **In the finale** | New code, following the organisers' rules on AI. |

**Privacy:** loads and answers stay on the phone. Loads sent by code are locked on the phone first, and the server never gets the code.

<details><summary><b>🎨 How the pictures are made</b></summary>

Scenes are modelled and path-traced in Blender: photo-scanned ground and rock, fractal trees with see-through leaves, clear-coat paint, mirror puddles, soft shadows, volumetric light, motion blur, skin pores, modelled eyeballs with a clear front, film grain.
In the browser (`public/js/film.js`) the camera only slides and zooms, so straight edges stay straight. The cursor shows a heat lens. With reduced motion set, the pictures stand still.

</details>

<details><summary><b>🗃️ Files</b></summary>

| Folder | What is in it |
|---|---|
| `public/engine` | Crops, simulator, shelf life, humidity and limits (`air.js`), blame, sealed record, tests against the simple alarm |
| `public/js` | Screens, roles, tour, Barfi, languages, film |
| `public/*.html` | First page, easy questions, app, QR trace page |
| `api`, `api.js`, `ask.js` | Server routes |
| `test` | 41 checks |

</details>

Credits and licences: [THIRD_PARTY.md](THIRD_PARTY.md)
