// The lamp runs, gate by gate: x, y, z, radius, kind ('' a pair of brackets, 'skim' one bracket beside a sign or lamp, 'under' low and wide), and a heading in radians where the line of its neighbours will not do.
// times: seconds for three wicks and for two. Any finish is worth one. hard 1 to 4. Checked by a scripted flyer in test/scenarios/openworld.js
export const LINES = [
  { id: 'drop', name: 'The Long Drop', hard: 1, times: [17, 23], gates: [[19, 43, 92, 5], [17.5, 39, 68, 5], [13, 35.5, 44, 5], [4, 32.5, 20, 5], [-8, 29.5, -4, 5], [-16, 26, -28, 5], [-17.5, 22, -54, 5], [-15, 18, -80, 5], [-16, 14, -106, 5], [-18, 10.5, -132, 5]],
    words: { first: "Teo: That's a lamplighter's line. They flew those to work. Uphill both ways, my mother says.", gold: 'Teo: Three wicks. There are old men on this channel being very quiet.' } },
  { id: 'doors', name: 'Nine Doors', hard: 2, times: [16, 22], gates: [[85, 40, 74, 4.6], [85, 34, 48, 4.4], [85, 28, 20, 4.4], [85, 23, -8, 4.2], [85, 18.5, -34, 4.2], [85, 14, -58, 4], [87, 11.5, -84, 4], [97, 10.5, -106, 4], [118, 9.5, -113, 4.2], [142, 8, -112, 4.6]],
    words: { gold: "Reid: There's a corner in the middle that wants to kill you. I've grown fond of it." } },
];
