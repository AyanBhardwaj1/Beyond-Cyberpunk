// Where the quiet things are: lookouts, benches, old caches, lenses, the workshop. Metres, world places; y is the floor. Checked by test/scenarios/openworld.js: nothing stands in a wall, everything has a floor and can be flown to.
// lookouts: the old signal lamps on the high decks. yaw: where the turn begins
export const LOOKS = [
  { id: 'nine', name: 'the garden tower', p: [-37.7, 132, -132.8], yaw: 1.83, say: "Teo: You're standing on the only good view of the fish market. Don't breathe in." },
  { id: 'twelve', name: 'the freight tower', p: [47, 120, -175.8], yaw: 2.88, say: 'Teo: Harbour side. Everything that ever fell off a boat ended up down there. Some of it opened a shop.' },
  { id: 'five', name: 'the east tower', p: [128.2, 130, -136.6], yaw: 1.05, say: "Teo: From there you can see Farrow End and why nobody wants to." },
  { id: 'seven', name: 'the west tower', p: [-138.6, 118, -20.8], yaw: 3.67, say: "Teo: That's Marrow Hill under you. The dark bits are the Choir. The very dark bits are the council." },
  { id: 'six', name: 'the clock tower', p: [111, 170, 17.6], yaw: 2.88, say: "Teo: Highest working lamp in the ward, that. Well. It's working now." },
  { id: 'ansel', name: 'High Ansel', p: [-161.4, 104.1, 85.5], yaw: 1.57, say: "Teo: High Ansel. People pay a great deal to live there and look at the rest of us." },
  { id: 'three', name: 'the north tower', p: [-111, 118, 147.6], yaw: 2.62, say: "Teo: You can see where Tenfold was. Is. I never know how to say it.\nReid: Was." },
  { id: 'skein', name: 'Skein Tower', p: [178.8, 117.7, 183.2], yaw: 3.9, say: 'Teo: Whole ward from there, corner to corner. Go on. Tell me which window is mine.\nReid: The one with the sock on the aerial.\nTeo: That sock is load-bearing.' },
];
// benches: somebody carried each of these up a great many stairs. face: where one looks
export const BENCHES = [
  { id: 'garden', p: [-55.4, 92.1, -135.4], face: 1.8, talk: ['Teo: You have stopped moving. Are you hurt?', "Reid: No. There's a bench.", "Teo: There's a bench. Up there.", 'Reid: And tomatoes.', "Teo: Who carries a bench up ninety metres?", 'Reid: Somebody with tomatoes.'] },
  { id: 'clock', p: [72.8, 65.8, -122.8], face: 2.6, talk: ['Reid: Do you ever go home, Teo?', 'Teo: I have a chair here and a chair at home. This one has you in it.', "Reid: That's nearly nice.", "Teo: It's a comment about chairs."] },
  { id: 'kite', p: [-116.9, 59.9, 82.5], face: .8, talk: ['Teo: My mother lit lamps, you know. This hill and the next.', 'Reid: You said.', "Teo: I say it a lot. She'd stop at the last one, every night, and stand there a minute with the pole on her shoulder. I asked her what she was looking at.", 'Reid: What was she looking at?', 'Teo: "All of them," she said. As if it was a silly question.'] },
  { id: 'linden', p: [188, 76.7, 21.5], face: 1.6, talk: ["Reid: You can hear the sea from here.", "Teo: That's the ventilation on Linden Stair.", 'Reid: Let me have it.', 'Teo: You can hear the sea from there.'] },
  { id: 'bell', p: [48.4, 42.9, 79.3], face: 2.9, talk: ["Teo: Can I ask you something I've got no business asking?", 'Reid: Usually you just ask.', 'Teo: Are you frightened, when you jump?', 'Reid: Not when I jump. When I am standing about, deciding.', 'Teo: And now?', "Reid: Now I'm sitting down."] },
  { id: 'basin', p: [47.2, 42.9, 174.3], face: 4.75, talk: ["Teo: You're very close to it there.", 'Reid: I know.', 'Teo: Forty-one people walked out of Tenfold because of you. I have the list. I wrote it.', 'Reid: I have the other list.', 'Teo: I know you do. I am only saying there are two.'] },
];
// caches: the rescue programme's own boxes, bolted to roofs in case. in: what is still inside
export const CACHES = [
  { id: 'moth', p: [-36.2, 21.4, -37.6], yaw: 2.9, inside: "Reid: Two blankets, a flask, a whistle. Somebody's drawn a face on the flask." },
  { id: 'brine', p: [177.4, 15.3, -187.1], yaw: 3.14, inside: 'Reid: Rope, forty metres. Still dry. They packed these well.' },
  { id: 'ditch', p: [140.1, 15.3, -133], yaw: 3.4, inside: "Reid: Heat packs, a torch, and a note. \"If you're reading this, sit down.\"\nTeo: Good advice." },
  { id: 'marrow', p: [-149.9, 15.5, -39.8], yaw: 4.2, inside: "Reid: Children's gloves. Six left hands.\nTeo: We never did find out about that." },
  { id: 'ashlar', p: [-171.1, 42.7, 56.6], yaw: 4.7, inside: "Reid: Spare harness. Mine, I think. It's got my bad knot in it." },
  { id: 'corbel', p: [-104.1, 49.7, 122.1], yaw: .3, inside: "Reid: Biscuits. Nine years old.\nTeo: Don't.\nReid: They're fine.\nTeo: He's eating them. He's actually eating them." },
];
export const SHOP = { p: [-10.15, -1.5, 8], half: [2.75, 4.5] };
// lenses: glass from the lamps of Tenfold, scattered over the ward the night it came down
export const LENSES = [[0,0.6,8],[0,3,131],[-164.2,33.4,-192.4],[146,26.3,-166.1],[190.2,27,77.9],[-187.1,50.7,-2.5],[-167.9,57.6,154.5],[-23.8,9.9,-176.1],[140.5,18.5,196.4],[158.3,103,-30.4],[-101.8,6.5,-72.1],[29.3,46,-89.1],[-91.1,15.7,94.3],[97,26.3,73],[-57.5,46.4,190.2],[-193.7,30,-119.5],[67,20.4,-27],[88.2,94.8,144.7],[77.7,6.5,-149.8],[-83.2,11.5,27.3],[-83.2,11.6,-135.7],[-167,6.5,-59.6],[-42.1,6.5,-69],[192.6,13.4,-76.5]];
