// Every figure, by the name used in ::fig{name="..."}. A module is loaded only when its figure is
// first on screen. Several names can share one module with different views.
import type { FigureModule } from './core';

export const registry: Record<string, () => Promise<FigureModule>> = {
  'flows': () => import('./flows'),
  'sphere': () => import('./sphere'),
  'spread': () => import('./spread').then((m) => m.view('spread')),
  'energy': () => import('./spread').then((m) => m.view('energy')),
  'tilt': () => import('./spread').then((m) => m.view('tilt')),
  'mixture': () => import('./spread').then((m) => m.view('mix')),
  'simplex': () => import('./triangle').then((m) => m.view('point')),
  'geodesics': () => import('./triangle').then((m) => m.view('lines')),
  'walls': () => import('./triangle').then((m) => m.view('walls')),
  'cover': () => import('./cover'),
  'gdpo': () => import('./gdpo'),
  'ties': () => import('./ties'),
  'valid': () => import('./valid'),
  'hodge': () => import('./hodge'),
  'orbits': () => import('./orbits'),
  'agreement': () => import('./agreement').then((m) => m.view('agreement')),
  'information': () => import('./agreement').then((m) => m.view('aim')),
  'bestofn': () => import('./bestofn'),
  'truncation': () => import('./truncation'),
  'pairs': () => import('./pairs'),
};
