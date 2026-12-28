<p align="center"><img src="docs/hero.svg" alt="Kadi: five links of a chain, the middle one broken" width="100%"></p>

**Kadi** follows a crate from the farm to the mandi, counts the hours it has left, and shows which handover cost the rest.
Team Mariners. Demo for the idea round of LOOP 2.0, AgriTech PS 6 (Post-Harvest Cold Chain Monitor).

> **Made before the event.** LOOP's terms do not allow pre-existing code in the finale, so this repo is a demo of the idea. The finale build is written fresh.

![The hub breaking the chain](docs/film.jpg)

## See it in 2 minutes
1. Open the site and scroll. One tomato crate goes from Pimpalgaon to Vashi. Move your cursor over the film for a heat view.
2. In the truck section, press **Open the door** and watch the crates by the door warm first.
3. Press **Guided tour**, or open the app and pick **Grapes**, a load that was kept cold. Under **Break it yourself** press **Cut the cooling** and watch the chain break.
4. Open **Kadi vs simple alarm**: the same trip under both alarms, then 200 new trips run on your own machine.
5. Press **Make a trip**: any crop (or type your own), the weather of any town on any date, your own route times and faults.
6. Switch the role at the top. Grower, transporter, mandi agent and manager each get their own home screen, numbers and tools.
7. Open **Handover record**: the loss shared in rupees, and a record that shows any edit.

## Run it
```
python dev_server.py      # or: npm start
npm test                  # 25 checks
```
Then open http://localhost:8000. Nothing to install, and every monitoring feature works without a key. For Vercel, import the repo and deploy as it is.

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
On the main demo trip the simple rule puts 66% on the hub and 17% on the second truck. Kadi puts 98% on the hub.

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
| Not proven yet | Real trucks. The test trips use the same kind of decay formula as Kadi, so real results will be worse. Hindi, Marathi and the 13 alert languages need a native speaker's check |
| Needs internet | Weather by place (Open-Meteo, no key) and Barfi's open questions |
| Pictures | Rendered by us in Blender. The people are 3D models, not photographs of real people. See `THIRD_PARTY.md` |

## How the pictures are made
Scenes are modelled and path-traced in Blender: photo-scanned ground and rock, fractal trees with see-through leaves, clear-coat paint, mirror puddles, soft shadows, volumetric light, motion blur, skin pores, modelled eyeballs with a clear front, film grain.
In the browser (`public/js/film.js`) the camera only slides and zooms, so straight edges stay straight. The cursor shows a heat lens. With reduced motion set, the pictures stand still.

## API
`GET /api/batches` · `GET /api/batches/KD-2417?hour=9.6` · `GET /api/crops` · `GET /api/benchmark?n=100` · `POST /api/analyse {crop, csv}` · `POST /api/simulate {crop, faults}` · `POST /api/ask {q}`. We store nothing you send. Open questions go to Google's Gemini when a key is set.

![Command centre](docs/app.jpg)
