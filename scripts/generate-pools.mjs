import fs from 'fs';

const KIDS_POOL = [
  // --- 世代1の超メジャー (30体) ---
  1, 4, 7, 25, 26, 39, 52, 54, 58, 63,
  65, 74, 77, 81, 95, 104, 113, 122, 129, 131,
  132, 133, 143, 144, 145, 146, 147, 149, 150, 151,
  // --- 世代2の超メジャー (15体) ---
  152, 155, 158, 172, 173, 175, 181, 196, 197, 202,
  243, 244, 245, 249, 251,
  // --- 世代3の超メジャー (15体) ---
  252, 255, 258, 280, 302, 327, 359, 380, 382, 383,
  384, 385, 386, 374, 349,
  // --- 世代4の超メジャー (15体) ---
  387, 390, 393, 399, 417, 427, 448, 470, 471, 475,
  478, 483, 484, 487, 493,
  // --- 世代5の超メジャー (15体) ---
  495, 498, 501, 519, 531, 570, 572, 585, 587, 595,
  641, 643, 644, 646, 647,
  // --- 世代6の超メジャー (15体) ---
  650, 653, 656, 659, 669, 676, 700, 701, 702, 703,
  716, 717, 718, 719, 722,
  // --- 世代7の超メジャー (15体) ---
  725, 728, 731, 742, 745, 764, 765, 778, 785, 786,
  791, 792, 800, 802, 807,
  // --- 世代8の超メジャー (15体) ---
  810, 813, 816, 819, 831, 845, 854, 869, 870, 884,
  887, 888, 889, 890, 898,
  // --- 世代9の超メジャー (15体) ---
  906, 909, 912, 919, 921, 924, 926, 929, 935, 938,
  978, 998, 1000, 1007, 1008,
];

const POKEMON_MAX = 1025;
const kidsSet = new Set(KIDS_POOL);

const pools = {
  kids: KIDS_POOL,
  normal: Array.from({ length: 649 }, (_, i) => i + 1),
  hard: Array.from({ length: POKEMON_MAX }, (_, i) => i + 1),
  gachi: Array.from({ length: POKEMON_MAX }, (_, i) => ({
    id: i + 1,
    weight: kidsSet.has(i + 1) ? 0.1 : 1.0,
  })),
};

fs.mkdirSync('public/data/pools', { recursive: true });
for (const [name, data] of Object.entries(pools)) {
  fs.writeFileSync(
    `public/data/pools/${name}.json`,
    JSON.stringify(data, null, 2),
    'utf-8'
  );
  console.log(`  wrote pools/${name}.json (${Array.isArray(data) ? data.length : 0} entries)`);
}
console.log('✅ Pools generated');
