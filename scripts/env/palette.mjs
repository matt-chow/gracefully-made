// Material ramps for v2 environment art, dark → light, hue-shifted (cool shadows, warm lights). See docs/ART_BIBLE.md.
export { NAVY as INK, GLINT, SHADOW } from '../pixel.mjs';

// architecture
export const BRICK = ['#3f1b22', '#6e2e2a', '#9a4735', '#bd6447', '#d98a62'];
export const BRICK_BROWN = ['#2f1d22', '#55352e', '#7a5040', '#9c6b52', '#bf8f6c'];
export const MORTAR = ['#5d5158', '#8f8382', '#b8ad9f', '#d6ccb8'];
export const LIMESTONE = ['#55505c', '#857f80', '#b0a796', '#d6ccb2', '#efe6cd'];
export const SANDSTONE = ['#5b4038', '#8a6650', '#b38d68', '#d4b283', '#ecd3a2'];
export const SLATE = ['#1a1c2b', '#2a2e40', '#3d4458', '#566079', '#7a86a0'];
export const VERDIGRIS = ['#22413f', '#336359', '#4e8a77', '#79b39b', '#a8d4b6'];
export const GLASS = ['#162231', '#24394f', '#3d5d77', '#6d92a8', '#b7d6dc'];
export const SHOPFRONT_GREEN = ['#14271f', '#1f3d31', '#2e5a45', '#467a5c', '#6c9c78'];
export const CREAM = ['#8c7a5f', '#b8a582', '#dccaa4', '#f2e6c8'];
export const AWNING_RED = ['#4a1724', '#7c2531', '#b23a3c', '#d9624f'];
export const WARM_LIGHT = ['#6a3418', '#c47a35', '#f0b75c', '#ffe3a0', '#fff6d6'];
export const COOL_LIGHT = ['#1f4c5a', '#3f8fa0', '#7fd0d6', '#d0f6f2'];

// street
export const ASPHALT = ['#211f2b', '#2c2a36', '#383541', '#45414c', '#55505a'];
export const CONCRETE = ['#5f5c66', '#7d7a80', '#9a9592', '#b4ada4', '#cbc3b5'];
export const GRANITE = ['#3e3d4a', '#5a5864', '#7a7682', '#9b97a0', '#bdb8bc'];
export const COBBLE = ['#2e2a35', '#463f4a', '#615760', '#7e7175', '#9c8e8a'];
export const PAVER = ['#4a2a2c', '#704036', '#955a45', '#b5775a', '#cf9877'];
export const PAINT_WHITE = ['#8c8a90', '#c6c2bc', '#e9e4d8'];
export const PAINT_YELLOW = ['#8a6a2a', '#c99d3e', '#e8c46a'];
export const IRON = ['#141322', '#23253a', '#363a50', '#525a72', '#7a849c'];
export const POST_RED = ['#4a1420', '#842430', '#bf3a35', '#e8634c'];

// nature
export const GRASS = ['#1b3329', '#294f36', '#3e6c40', '#5f8c48', '#8fb35c'];
export const FOLIAGE = ['#132722', '#1c3d31', '#2a5a3d', '#457a43', '#6f9c4c', '#a3c062'];
export const BARK = ['#251a20', '#3e2a29', '#5c4033', '#7c5a43'];
export const SOIL = ['#2a1c1e', '#45302a', '#634635'];
export const BLOOM = { pink: ['#7a2e4a', '#c45a78', '#ef94a6'], yellow: ['#8a6420', '#d9a634', '#f6d873'], white: ['#9a9aa8', '#dcd8d6', '#fbf7ee'], violet: ['#3d2a5c', '#6a4a96', '#9c82c8'] };

// interiors & furniture
export const OAK = ['#3a2424', '#61402f', '#8c5f40', '#b48256', '#d3a774'];
export const WALNUT = ['#251820', '#3f2a2a', '#5e4033', '#80583f', '#a37752'];
export const MARBLE = ['#7d7b88', '#aeabb2', '#d6d2d0', '#f2eee8'];
export const CHROME = ['#2f3646', '#5b6678', '#94a2b2', '#d4e0e8', '#f8fbfc'];
export const BRASS = ['#5e3a26', '#8f5d35', '#c4924a', '#ecc477', '#fbe6ae'];
export const CERAMIC = ['#7d8aa0', '#b8c4cc', '#e2e6e2', '#f9f6ec'];
export const LEATHER = ['#3c1a22', '#66293a', '#934049', '#bf6560'];
export const FABRIC_TEAL = ['#16343a', '#215055', '#33736f', '#55998a'];
export const COFFEE = ['#2a171b', '#4a2a24', '#6e4330', '#9a6a46'];

// vehicles: body ramps (dark → light), used with GLASS, CHROME and IRON tyres
export const CAR_PAINT = [
  ['#3a1420', '#6c2230', '#a5333a', '#d4584d', '#f08a6e'], // cherry
  ['#16303a', '#22505a', '#35767a', '#5aa196', '#93c9b4'], // teal
  ['#3d3420', '#7a6230', '#c09a40', '#e6c45e', '#f8e49a'], // mustard
  ['#1d2040', '#2f3a6e', '#4a5ea0', '#7488c8', '#aab8e6'], // blue
  ['#5a5660', '#9c968f', '#d2ccc0', '#eee8da', '#fffaf0'], // cream
  ['#1b3433', '#294a42', '#3a6150', '#59836a', '#91ad83'], // forest green
  ['#20222f', '#353847', '#505665', '#747e89', '#abb4b4'], // charcoal
  ['#373b49', '#646c7c', '#919dab', '#bcc8cd', '#e4e9df'], // silver
  ['#4e331e', '#906023', '#cc952a', '#efbc3c', '#ffe389'], // taxi yellow
  ['#321926', '#55263a', '#803c50', '#a65362', '#d68183'], // burgundy
];
