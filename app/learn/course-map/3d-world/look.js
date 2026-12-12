// How the 3D journey world looks (app/learn/course-map/3d-world/world.js): its colours, its sizes, the
// camera's angle, and the shared materials (paint) every part of the world is drawn with.
// A pale, sunlit Mars: warm white sand, soft stone, white buildings. One small palette.

import * as THREE from '../../../../outside-libraries/three.js';

export const COLOURS = {
  sky: '#efe8e1',
  sand: '#e6d8c8',
  sandLight: '#f0e7dc',
  sandDark: '#cdb8a2',
  stone: '#ece6dd',
  white: '#f6f3ee',
  metal: '#c8ccd3',
};

/** The colour of a level's ring on its pad. */
export const LEVEL_COLOURS = { done: '#22b86c', next: '#2f6df0', skipped: '#f29a1c', ahead: '#aeb4be' };

export const PAD_RADIUS = 1.55; // metres
export const ROAD_HALF_WIDTH = 1.7;
export const CHAPTER_EDGE = 4; // how far past its city a chapter's ground reaches
export const CITY_CORNER_RADIUS = 4; // a city platform's rounded corners

/** The camera's angle: how far it tips down from straight above, how far it turns, and its lens. */
export const VIEW = { tilt: 0.88, turn: 0.42, lens: 16 };
/** How much further back a long lens stands to see as much as a 30° lens would. */
export const LENS_DISTANCE = Math.tan((30 * Math.PI) / 360) / Math.tan((VIEW.lens * Math.PI) / 360);

const paint = (settings) => new THREE.MeshStandardMaterial(settings);

/** Every shared material, by name. Each chapter has one strong colour and a dim one. */
export function makeTheMaterials() {
  return {
    white: paint({ color: COLOURS.white, roughness: 0.5, metalness: 0.02 }),
    stone: paint({ color: COLOURS.stone, roughness: 0.82 }),
    stoneTop: paint({ color: '#fbfaf8', roughness: 0.38 }),
    metal: paint({ color: COLOURS.metal, roughness: 0.35, metalness: 0.7 }),
    dark: paint({ color: '#2a2d34', roughness: 0.7, metalness: 0.2 }),
    panel: paint({ color: '#23365e', roughness: 0.2, metalness: 0.7 }),
    glass: new THREE.MeshPhysicalMaterial({ color: '#e8f4f8', roughness: 0.05, metalness: 0, transparent: true, opacity: 0.32, envMapIntensity: 1.4, depthWrite: false }),
    plant: paint({ color: '#5fa86a', roughness: 0.8 }),
    curb: paint({ color: '#f5f1eb', roughness: 0.8 }),
    rock: paint({ color: '#cfb497', roughness: 0.95, flatShading: true }),
    geodesic: paint({ color: COLOURS.white, roughness: 0.45, flatShading: true }),
    accentMars: paint({ color: '#f25a2c', roughness: 0.42 }),
    accentLaunch: paint({ color: '#2563f0', roughness: 0.38 }),
    accentCity: paint({ color: '#0fb3a2', roughness: 0.38 }),
    dimMars: paint({ color: '#d9a693', roughness: 0.5 }),
    dimLaunch: paint({ color: '#9fb1d8', roughness: 0.5 }),
    dimCity: paint({ color: '#95c9c2', roughness: 0.5 }),
    navy: paint({ color: '#1f2a44', roughness: 0.5, metalness: 0.2 }),
    window: paint({ color: '#25344f', roughness: 0.15, metalness: 0.6, emissive: '#8fd3ff', emissiveIntensity: 0.32 }),
    concrete: paint({ color: '#e6e1da', roughness: 0.9 }),
    path: paint({ color: '#cbb89e', roughness: 0.95 }),
    paintWhite: paint({ color: '#fbfaf7', roughness: 0.7 }),
    padSide: paint({ color: '#b9bec7', roughness: 0.7, metalness: 0.1 }),
    curbWall: paint({ color: '#a99c8b', roughness: 0.9, side: THREE.DoubleSide }),
    paint: paint({ color: '#f2b33d', roughness: 0.7 }),
    beacon: paint({ color: '#ff5a3c', emissive: '#ff3b1f', emissiveIntensity: 1.4 }),
    plateTop: paint({ color: '#e2cfb8', roughness: 0.9 }),
    plateLow: paint({ color: '#9aa1ad', roughness: 0.85 }),
    gateLamp: paint({ color: '#ffffff', emissive: '#fff1c8', emissiveIntensity: 2 }),
    lamp: paint({ color: '#ffffff', emissive: '#ffe2b0', emissiveIntensity: 1.2 }),
    craterFloor: paint({ color: COLOURS.sandDark, roughness: 1 }),
  };
}

/** The three chapters' strong colours, in order (Mars Base, Launch Bay, Python City). */
export const chapterColours = (materials) => [materials.accentMars, materials.accentLaunch, materials.accentCity];
/** The three chapters' dim colours, for levels not reached yet. */
export const dimChapterColours = (materials) => [materials.dimMars, materials.dimLaunch, materials.dimCity];
