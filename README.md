<p align="center"><img src="docs/hero.svg" alt="Kadi: five links of a chain, the middle one broken" width="100%"></p>

**Kadi** follows a crate from the farm to the mandi, counts the hours it has left, and shows which handover cost the rest.
Team Mariners. Demo for the idea round of LOOP 2.0, AgriTech PS 6 (Post-Harvest Cold Chain Monitor).

> **Made before the event.** LOOP's terms do not allow pre-existing code in the finale, so this repo is a demo of the idea. The finale build is written fresh.

![The hub breaking the chain](docs/film.jpg)

## See it in 2 minutes
1. Open the site and scroll. One tomato crate goes from Pimpalgaon to Vashi. Move your cursor over the film for a heat view.
2. In the truck section, press **Open the door** and watch the crates by the door warm first.
3. Press **Open the app**, choose **Transporter**, then **Play the trip**.
4. Open **Handover record** and change a temperature. The record shows which entry was touched.
5. Open **Kadi vs simple alarm** and run 200 new trips on your own machine.

## Run it
```
python dev_server.py      # or: npm start
npm test                  # 15 checks
```
Then open http://localhost:8000. Nothing to install: no packages, no keys. For Vercel, import the repo and deploy as it is.

## What PS 6 asks for, and where it is
| Asked | Where |
|---|---|
| Read time-series readings per batch | `engine/sim.js` (simulator), `engine/ingest.js` (CSV), `POST /api/analyse` |
| Flag readings outside the safe range, with duration | "What happened" list, `excursions()` |
| Spoilage-risk score and batch journey | Risk card, chain, public trace page |
| Remaining shelf life with crop decay models | `engine/shelf.js`, 9 crops |
| Anomaly detection | `trust()` finds spikes, frozen probes and gaps |
| Which stage caused the loss | `accountability()` |
| Comparison with a simple threshold rule | `engine/benchmark.js`, app tab, landing |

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
| Our working values | How fast each crop ages with heat (Q10), chilling points, hours needed on the stall, prices, transport cost |
| Not proven yet | Real trucks. The test trips use the same kind of decay formula as Kadi, so real results will be worse. Hindi, Marathi and the 13 alert languages need a native speaker's check |
| Needs internet | Only "Use today's Vashi weather" (Open-Meteo, no key) |
| Pictures | Rendered by us in Blender. The people are 3D models, not photographs of real people. See `THIRD_PARTY.md` |

## How the pictures are made
Scenes are modelled and path-traced in Blender, then brought to life in the browser. Each scene ships colour, depth and a mask of what may move.

| In the render | In the browser (`public/js/film.js`) |
|---|---|
| Photo-scanned ground and rock, with real displaced geometry near the camera | Parallax occlusion mapping from the depth map |
| Fractal trees with alpha-masked leaves and leaf translucency | Wind on leaves only |
| Clear-coat metallic flake paint, ray-traced reflections | Ripple simulation and flow map on the wash tank: move your cursor through the water |
| Mirror puddles, soft shadows, ambient occlusion | Light shafts, lit dust, drifting particles |
| Volumetric light in the mandi, bloom, aerial perspective | Road dust and heat haze |
| Motion blur on the moving truck, wheels turning | Quality steps down by itself on slow machines; still pictures with reduced motion |
| Skin pores, wet eyes, 35 mm look and film grain; feathers and fur as strands | |

## API
`GET /api/batches` · `GET /api/batches/KD-2417?hour=9.6` · `GET /api/crops` · `GET /api/benchmark?n=100` · `POST /api/analyse {crop, csv}` · `POST /api/simulate {crop, faults}`. Nothing sent is stored.

![Command centre](docs/app.jpg)
