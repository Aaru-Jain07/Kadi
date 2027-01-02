<p align="center"><img src="docs/hero.svg" alt="Kadi: five links of a chain, the middle one broken" width="100%"></p>

**Kadi** follows a crate from the farm to the mandi, counts the hours it has left, and shows which handover cost the rest.
Team Mariners. Demo for the idea round of LOOP 2.0, AgriTech PS 6 (Post-Harvest Cold Chain Monitor).

> **Made before the event.** LOOP's terms do not allow pre-existing code in the finale, so this repo is a demo of the idea. The finale build is written fresh.

![The hub breaking the chain](docs/film.jpg)

## 60 seconds for judges

Press **See it work** on the first screen to go straight to the app. The short film can be skipped.
| | |
|---|---|
| **What it is** | A load of fruit or vegetables gets a sealed record that passes from phone to phone. Kadi counts the selling hours left and names the handover that cost the rest. |
| **Try it** | Open the site, press **I am sending a load**, and answer eleven easy questions. Send the link to a second phone and press **I am the driver**. |
| **Only looking?** | **Open the sample loads**, or press **Guided tour** and then **Play by itself**. |
| **What is ours** | Blame follows the cause, not the last person holding the load. In about 400 test trips with one planted fault, Kadi named the right holder in 100%, a simple rule in 62%. |
| **Limits** | Sample trips are simulated. Real loads use a few readings by hand, so the hours are an estimate. |

## One load, three phones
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

![Phone screens: choose a crop, give the temperature, mark spoilt crates, and the plan](docs/easy.jpg)

## What each person gets
| Page | What it does |
|---|---|
| **Today** | Hours left, what to do next, and a plan that ticks itself and opens the next step |
| **Loads** | Real and sample loads: chain, chart, heatmap, alerts, blame, loss sharing, make any trip |
| **Heat** | Seven days for any place, the coolest eight hours to travel, a district map for every state, official warnings |
| **Places** | State, district, address and PIN for both ends, sealed with the load. They set the weather, the letter and the driver's directions |
| **Money** | Five questions that show what could stop the payment, the law in short, a letter, and follow-up with dates |
| **Papers**, **Questions**, **Rules** | What to keep, 14 answers read aloud, and every rule with its source and a test you can run |

Barfi asks each question aloud and a small hand shows where to press. Everything is in English, Hindi and Marathi. The phone's Back button goes back one question, and answers stay on the phone until they are signed. **Ctrl K** finds any load, page or question.

## Try the engine in 2 minutes
1. Open the site and scroll. One tomato crate goes from Pimpalgaon to Vashi. Move your cursor over the film for a heat view.
2. In the truck section, press **Open the door** and watch the crates by the door warm first.
3. Press **Guided tour**, or open the app and pick **Grapes**, a load that was kept cold. Under **Break it yourself** press **Cut the cooling** and watch the chain break.
4. Open **Kadi vs simple alarm**: the same trip under both alarms, then 200 new trips run on your own machine.
5. Press **Make a trip**: any crop (or type your own), the weather of any town on any date, your own route times and faults.
6. Switch the role at the top. Grower, transporter, hub, mandi agent and manager each get their own home screen, numbers and tools.
7. Open **Handover record**: the loss shared in rupees, and a record that shows any edit.

## Run it
```
python dev_server.py      # or: npm start
npm test                  # 37 checks
```
Then open http://localhost:8000. Nothing to install, and every monitoring feature works without a key. For Vercel, import the repo and deploy as it is.

### Turn on codes with photos (optional)
In Vercel open Storage, add **Upstash for Redis**, connect it to this project and redeploy. Until then the code is hidden and the link does the job.
To try two phones on one laptop: `KADI_STORE=memory npm start`.

### Let Barfi answer any question (optional)
Make a key in Google AI Studio, then add it in Vercel under Settings, Environment Variables as `GEMINI_API_KEY`, and redeploy. The key stays on the server (`ask.js`).
Without a key Barfi still answers about loads, crop storage and sums, and looks up the rest on Wikipedia.
Optional: `GEMINI_MODEL` picks the model, `ASK_DAILY_CAP` limits questions a day per running server (800 if not set). For a hard limit, set a quota on the key itself.

## What PS 6 asks for, and where it is
| Asked | Where |
|---|---|
| Read time-series readings per batch | `engine/sim.js` (simulator), `engine/ingest.js` (CSV), `POST /api/analyse` |
| Flag readings outside the safe range, with duration | **Alerts** tab with a CSV download, `alertLog()` |
| Spoilage-risk score and batch journey | Risk card, chain, heatmap, public trace page with a QR label |
| Remaining shelf life with crop decay models | `engine/shelf.js`, 45 crops plus any you describe |
| Anomaly detection | `trust()` finds spikes, frozen probes and gaps |
| Which stage caused the loss | `accountability()`, and `settle()` to share the loss |
| Comparison with a simple threshold rule | Side by side on one trip (`simpleRings()`, `kadiCalls()`), then on hundreds (`engine/benchmark.js`) |

## The idea that is ours
Fruit stays warm for hours after a bad stop. A simple rule then blames the next truck, because the load was hot while that truck had it.
Kadi removes one holder's extra heat, lets the leftover heat fade the way fruit really cools, replays the trip and counts the hours that come back.
In the main sample the crates stand nearly nine hours on a hot dock. A good hub would have kept the risk under 10%. As it went, the load arrives with a 59% chance of not lasting long enough to sell.

### Does it name the right holder?
We planted faults in about 400 simulated trips for each row, so the true answer was known (`engine/blametest.js`).

| Holder who cost the most | Kadi | Simple rule |
|---|---|---|
| One fault | 100% | 62% |
| Two faults | 98% | 78% |
| Two faults, fruit warms 1.6 times slower than Kadi assumes | 95% | 69% |
| Two faults, fruit warms in 0.6 of the time Kadi assumes | 93% | 83% |

These trips have a sensor reading every five minutes. Real loads with a few hand readings are less certain.

For loads passed by hand, the name also follows the cause: someone who takes a hot load and cools it is not named for the heat (`cause()` in `engine/passport.js`). If a handover was skipped, Kadi names nobody. Time a load waits at the farm is shown but never blamed or charged to anyone.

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

## Where heatmaps are used, and why
| Heatmap | Question it answers |
|---|---|
| Zone by time (Journey) | Where in the truck did it get warm, and when? |
| Start time by hub wait (Plan a trip) | When should this load leave, and how long may the hub hold it? |
| Load by stage (All loads) | Which stage should we fix first? |

## Test result
400 simulated trips that were not used for tuning (`npm test` repeats this exactly).

| | Kadi | Simple alarm* |
|---|---|---|
| Losing loads caught | 88% | 80% |
| Good loads flagged by mistake | 16% | 67% |
| Median warning before arrival | 7.8 h | 3.3 h |

\* Alarm after 5 hours in a row outside range: on the tuning trips, the delay that caught about as many losses as Kadi. Shorter delays go off on nearly every trip.

## What is real and what is not
| | |
|---|---|
| Simulated | Every trip, reading, person and holder |
| From a source | Storage temperature, humidity and days: [FAO Table 5](https://www.fao.org/4/y4893e/y4893e06.htm). Tomato loss 11.61%: [WRI India citing NABCONS 2022](https://wri-india.org/node/45201) |
| Our working values | The benchmark uses the first 9 crops. The other 36 take storage data from the same FAO table and the rest from us. |
| Also ours | How fast each crop ages with heat (Q10), chilling points, hours needed on the stall, prices, transport cost |
| Law and subsidy | [Rule 20, Maharashtra market rules](https://future.indiankanoon.org/doc/82456697/), [Section 16, Carriage by Road Act](https://lawgist.in/carriage-by-road-act/16), [PIB on cold storage subsidy](https://pib.gov.in/PressReleasePage.aspx?PRID=2146934). Checked 29 December 2026. We are students, not lawyers |
| Seal | Shows a single entry was not changed after sealing. A record rebuilt from the start is only caught by comparing seal numbers, or by a phone that already holds the original. It cannot stop someone typing a false number the first time |
| Not proven yet | No sign-in, so a holder's name is only what they typed. Real trucks. The test trips use the same kind of decay formula as Kadi, so real results will be worse. Hindi, Marathi and the 13 alert languages need a native speaker's check |
| Needs internet | Weather (Open-Meteo, no key), official warnings (NDMA SACHET), codes, and Barfi's open questions |
| Pictures | Rendered by us in Blender. The people are 3D models, not photographs of real people. See `THIRD_PARTY.md` |

## How AI was used

This idea-round demo was made before the event, with much of the code written by Claude (Anthropic). Our team chose the problem and directed the features. We will write new code in the finale, following the organisers' rules.

## How the pictures are made
Scenes are modelled and path-traced in Blender: photo-scanned ground and rock, fractal trees with see-through leaves, clear-coat paint, mirror puddles, soft shadows, volumetric light, motion blur, skin pores, modelled eyeballs with a clear front, film grain.
In the browser (`public/js/film.js`) the camera only slides and zooms, so straight edges stay straight. The cursor shows a heat lens. With reduced motion set, the pictures stand still.

## API
`GET /api/batches` · `GET /api/batches/KD-2417?hour=15` · `GET /api/crops` · `GET /api/benchmark?n=100` · `POST /api/analyse {crop, csv}` · `POST /api/simulate {crop, faults}` · `POST /api/ask {q}`. `GET·POST /api/pass` carries locked loads, `GET /api/alerts` reads the SACHET feed. Apart from locked loads sent by code, we store nothing. Open questions go to Google's Gemini when a key is set.

![Command centre](docs/app.jpg)
