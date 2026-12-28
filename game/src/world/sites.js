// The rooftops and yards the Choir holds. Metres, world places. Each entry:
//   at      where the still stands (its base)        r how far the place reaches        block(s) whose light it drinks, dim: what is left of it
//   guards  [figure, walk: points, wait]             the first ones always, the later ones as the player gets better (see posts.js)
//   build(S, C)   the place's own things, in world metres relative to `at`     solids [x, y, z, hx, hy, hz, kind, yaw] likewise
//   trick   what can be used against them            alarm what happens when they are left to shout
//   words   Teo and Reid, short
const B = 'choir_blade', R = 'choir_brute', L = 'choir_lantern';
export const SITES = [
  { id: 'quillon', name: 'Quillon Yard', at: [119, 0, -197], r: 24, blocks: [4], alarm: 'more', trick: 'crane',
    guards: [[B, [[121.5, 0, -190], [128, 0, -186.5]]], [B, [[127.2, 0, -187.6], [121, 0, -191.2]]], [R, [[117.4, 0, -193.4], [122.4, 0, -200.6]]], [L, [[134.5, 0, -202], [137.5, 0, -192], [131, 0, -188]]], [B, [[116.5, 0, -203], [116.5, 0, -185.5], [104, 0, -184]]]],
    crane: { mast: [134.8, 0, -190.6], tall: 15.5, tip: [117.5, -190.2], load: [121.8, 8.2, -190.3], lever: [133.2, 0, -190.4] }, cords: [[127.6, 15.6, -190.2], [133.4, 6.2, -202.6]],
    words: { see: ["Teo: Quillon Yard. The dark patch with the crane. They've put a still in it.", 'Reid: A what?', "Teo: It drinks light. The whole block's on candles."], loud: ["Teo: That's Quillon back on. Someone's waving a tea towel at you."], quiet: ["Teo: Quillon's lit and nobody heard a thing. I'm almost annoyed."] } },
  { id: 'reed', name: 'Low Reed Court', at: [-107.5, 0, -188.4], r: 20, blocks: [1], alarm: 'glare', trick: 'fuse', dark: { r: 21, k: .07 },
    guards: [[B, [[-113.4, 0, -181.4], [-122, 0, -181.4]]], [L, [[-110, 0, -190.4], [-124, 0, -190.4]]], [B, [[-105, 0, -185.4], [-105, 0, -179.6]]], [R, [[-112, 0, -188], [-119.6, 0, -182.6]]], [B, [[-125.4, 0, -183], [-125.4, 0, -190], [-120, 0, -192]]]],
    fuse: { from: [-124, 1.35, -186.6], dir: [-1, 0, 0] },
    words: { see: ["Teo: Low Reed Court's gone off the board. Not dim. Off.", 'Reid: Then nobody sees me come in.', "Teo: You won't see you come in."], loud: ['Teo: Low Reed is back. The courtyard cat is furious.'], quiet: ["Teo: They're still standing about in there wondering who turned the lights on."] } },
  { id: 'farrow', name: 'Farrow Landing', at: [150.6, 20.02, -148.6], r: 22, blocks: [11], alarm: 'more', trick: 'bell',
    guards: [[B, [[150.4, 20, -144], [150.4, 20, -137.4]]], [L, [[151.2, 20, -139], [149.4, 20, -145.6]]], [B, [[156, 0, -150], [156, 0, -139.4], [168, 0, -139.4]]], [R, [[150.4, 20, -135.6], [150.4, 20, -141]]], [B, [[170, 0, -148], [158, 0, -151]]]],
    landing: { x: [148.3, 152.9], z: [-151.6, -133.6], y: 20 }, bell: [148.9, 20, -134.6],
    words: { see: ["Teo: They've got the tram stop at Farrow End. Trams go through without stopping. So would I.", 'Reid: What do they want with a tram stop?', 'Teo: The lamps. Forty of them, and a view.'], loud: ["Teo: Farrow's yours. First tram that stops, eleven people get off and all of them look at the floor. There's some coats on it."], quiet: ['Teo: Farrow Landing, open for business. The timetable is still a lie.'] } },
];
