// World outlines (Natural Earth 1:110m via world-atlas), as GeoJSON.
import { feature, mesh } from 'topojson-client';
import topo from 'world-atlas/countries-110m.json';

export const land = feature(topo, topo.objects.land);
export const countries = feature(topo, topo.objects.countries);
export const borders = mesh(topo, topo.objects.countries, (a, b) => a !== b);
