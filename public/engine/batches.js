// Demo consignments. People, holders and trips are invented; the maths is not.
import { simulate, STAGES } from './sim.js';
export const BATCHES = [
  { id: 'KD-2417', crop: 'tomato', seed: 11, qty: 2400, route: ['Pimpalgaon', 'Kasara hub', 'Vashi'], now: 15, grower: 'Godavari Growers', weather: { mean: 24, amp: 10 }, faults: [{ type: 'delay', stage: 'hub', hours: 8 }, { type: 'spike', stage: 'truck1', at: .45, hours: .17, probe: 2, value: 44 }], title: 'Left on the dock' },
  { id: 'KD-2418', crop: 'grape', seed: 23, qty: 1800, route: ['Dindori', 'Igatpuri hub', 'Vashi'], now: 8.6, grower: 'Vineyard Co-op', faults: [], title: 'Kept cold' },
  { id: 'KD-2419', crop: 'strawberry', seed: 31, qty: 600, route: ['Mahabaleshwar', 'Pune hub', 'Vashi'], now: 7, grower: 'Hill Berry Group', faults: [{ type: 'cooling-off', stage: 'truck1', at: .25, hours: 2.6 }], weather: { mean: 25, amp: 5 }, title: 'Cooling failed on leg 1' },
  { id: 'KD-2420', crop: 'okra', seed: 47, qty: 1500, route: ['Junnar', 'Narayangaon hub', 'Pune'], now: 10.5, grower: 'Kukadi Farmers', faults: [{ type: 'door-open', stage: 'truck2', at: .2, hours: 1.1 }], title: 'Door left open' },
  { id: 'KD-2421', crop: 'mango', seed: 59, qty: 3000, route: ['Ratnagiri', 'Mahad hub', 'Vashi'], now: 6.2, grower: 'Konkan Orchards', faults: [{ type: 'stuck', stage: 'truck1', at: .15, hours: 2.2, probe: 1 }], weather: { mean: 29, amp: 4 }, title: 'Frozen sensor' },
  { id: 'KD-2422', crop: 'spinach', seed: 67, qty: 700, route: ['Manchar', 'Chakan hub', 'Pune'], now: 11.2, grower: 'Bhima Greens', faults: [{ type: 'no-precool', stage: 'pack' }], title: 'Skipped pre-cooling' }];
export const tripOf = b => simulate({ crop: b.crop, seed: b.seed, faults: b.faults, weather: b.weather, start: b.start, stages: b.hours ? STAGES.map(s => ({ ...s, hours: b.hours[s.id] ?? s.hours })) : STAGES });
