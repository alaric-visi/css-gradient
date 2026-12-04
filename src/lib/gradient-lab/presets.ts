import { createDefaultState, type GradientState } from './model';
import { stateFromSearchParams } from './url';

/** Hand-picked starting points, stored in the same format as share links. */
const PRESET_QUERIES: { name: string; query: string }[] = [
  { name: 'Indigo Drift', query: 'stops=6366F1,06B6D4&style=linear&angle=135' },
  { name: 'Ember', query: 'stops=FDE68A,F97316,BE123C&style=linear&angle=160&in=oklab' },
  { name: 'Lagoon', query: 'stops=0F766E,22D3EE,E0F2FE&style=linear&angle=200&in=oklch' },
  { name: 'Peach Fuzz', query: 'stops=FFD3B6,FFAAA5,FF8B94&style=linear&angle=120' },
  { name: 'Aurora', query: 'stops=22C55E,06B6D4,8B5CF6,EC4899&style=linear&angle=110&in=oklch' },
  { name: 'Midnight', query: 'stops=0F172A,1E1B4B,312E81&style=linear&angle=180' },
  { name: 'Citrus', query: 'stops=FACC15,A3E635,22C55E&style=linear&angle=45&in=oklab' },
  { name: 'Rose Glow', query: 'stops=FFE4E6,FB7185,9F1239&style=radial&at=30,20&in=oklab' },
  {
    name: 'Spotlight',
    query: 'stops=F8FAFC,94A3B8,0F172A&style=radial&at=50,0&shape=ellipse&size=farthest-side',
  },
  { name: 'Solar Flare', query: 'stops=FEF3C7,F59E0B,7C2D12&style=radial&at=50,100&in=oklch' },
  {
    name: 'Prism',
    query: 'stops=F43F5E,F59E0B,22C55E,3B82F6,A855F7&style=conic&angle=0&at=50,50&in=oklch',
  },
  {
    name: 'Spectrum Loop',
    query: 'stops=EF4444,3B82F6&style=conic&angle=90&at=50,50&in=oklch&hue=longer',
  },
  {
    name: 'Stripes',
    query: 'stops=6366F1-0,6366F1-10,A5B4FC-10,A5B4FC-20&style=linear&angle=45&rep=1',
  },
  { name: 'Ripples', query: 'stops=0EA5E9-0,BAE6FD-6,0EA5E9-12&style=radial&at=50,50&rep=1' },
  { name: 'Frosted', query: 'stops=FFFFFF80,FFFFFF00&style=linear&angle=160' },
  { name: 'Mono Slate', query: 'stops=E2E8F0,64748B,1E293B&style=linear&angle=90&in=oklab' },
];

export interface Preset {
  name: string;
  state: GradientState;
}

export const PRESETS: Preset[] = PRESET_QUERIES.map(({ name, query }) => ({
  name,
  state: stateFromSearchParams(new URLSearchParams(query), createDefaultState())!,
}));
