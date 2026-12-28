// What people say. "R:" is Reid, everything else is whoever he is talking to. Short, dry, odd, kind. Nobody explains what can be seen.
// The twelve with names: talks are had in order, one a visit. A talk may ask a favour, and the next one waits until it is done.
//   { say: [...], after: 'home' }   only once that mission of the story is done (W.story.X.save.done); small talk until then
//   favour: { kind: 'carry', to: name, at: p, what }     take it to somebody, who then says `then`
//           { kind: 'fetch', at: p, thing, what }        it lies at p (on a roof); bring it back, then `back` is said
export const PEOPLE = {
  odile: { name: 'Odile', place: 'Halyard Market', look: { build: 'broad', parts: { head: 'noor', hair: 'scarf', top: 'apron', bottom: 'skirt', shoes: 'boots' }, colours: { top: [.17, .27, .36], accent: [.40, .36, .28], hat: [.12, .03, .06] } }, talks: [
    ['Turnips. Two a bunch.', "R: Nobody's asked me for money in a while.", "I'm asking."],
    ['Meridian put a lock on my scale. For accuracy.', 'R: Is it accurate?', "It's locked."],
    { say: ['Take this to Ferro. The one who lives on a ladder.', "R: It's a turnip.", "He'll know."], favour: { kind: 'carry', to: 'ferro', what: 'a turnip, for Ferro' }, then: ['Ah. She wants the lock off.', 'R: You got that from a turnip?', 'What else would it mean?'] },
    ['Lock is off. Turns out I have been two grams heavy since spring.', 'R: You could drop the price.', "Let's not lose our heads."],
    ['You look like somebody who eats standing up.', 'R: I sit down on Sundays.', 'Good. Bring a chair on Sunday.'] ] },
  ferro: { name: 'Ferro', place: 'Halyard Market', look: { build: 'slim', parts: { head: 'sam', hair: 'cap', top: 'work', bottom: 'trousers', shoes: 'boots' }, colours: { top: [.045, .125, .150], hat: [.42, .40, .12] } }, talks: [
    ["Don't talk to me, I'm at height.", "R: You're on the second rung.", 'And I feel every inch of it.'],
    ['You drink from my lamps. I see the needle drop when you go by.', 'R: Sorry.', "No, no. It's nice to be asked after."],
    ['I hung the work lights at Tenfold. Floors one to five.', 'R: They were still on.', 'Were they?', 'R: Every one. I could see where to put my hands.', '...', 'Right. Good. Pass me that screwdriver.'],
    ['My wife asks who I talk to all night. I said, a colleague.', 'R: That me?', "You're very junior."] ] },
  bao: { name: 'Bao', place: 'Halyard Market', look: { build: 'heavy', parts: { head: 'mira', hair: 'cap', top: 'apron', bottom: 'trousers', shoes: 'low' }, skin: [.50, .31, .21], colours: { top: [.36, .33, .29], accent: [.045, .17, .175], hat: [.36, .33, .29] } }, talks: [
    ['Sit.', "R: I'm working.", 'So is the soup.'],
    ['Nine of the Choir ate here last week. Every spoon went up at the same time.', 'R: Did they say anything?', 'They left nine tips. All the same coin. I keep them in a separate jar.'],
    { say: ['A gull took my ladle.', 'R: A gull.', 'It went up on that roof, and it looked back at me.'], favour: { kind: 'fetch', near: [36, 0, -147], thing: 'ladle', what: "Bao's ladle" }, back: ['You washed it.', 'R: It was raining.', "I'll tell people you washed it."] },
    ['There is a bowl here with your name on it. Spelled wrong. We drew lots.', 'R: Who won?', 'Nobody. It is very wrong.'] ] },
  lio: { name: 'Lio', place: 'Halyard Market', look: { build: 'slim', parts: { head: 'mira', hair: 'bob', top: 'work', bottom: 'loose', shoes: 'low' }, colours: { top: [.120, .030, .055] } }, talks: [
    ['Any requests?', 'R: Something quiet.', "It doesn't do that."],
    ['Fourth floor, that side. Somebody hums along every night. Always flat.', "R: I'll listen for it.", "Don't tell them. They'd stop."],
    ["My brother's with the Choir. Eleven years he couldn't hold a tune.", 'R: And now?', "Perfect pitch. That's how I know it isn't him."],
    ['If you meet him. Tall, bad haircut. Not on the left side, he has a tooth.', "R: I'll go right.", "You're all right, you know."],
    { say: ['He came by. Stood at the back. Clapped in the wrong place.', 'R: Is that good?', 'I nearly dropped the thing.'], after: 'home' } ] },
  yusra: { name: 'Yusra', place: 'Halyard Market', look: { build: 'average', parts: { head: 'abe', hair: 'rain', top: 'raincoat', bottom: 'loose', shoes: 'boots' }, colours: { top: [.40, .42, .11], hat: [.40, .42, .11], trim: [.028, .030, .036] } }, talks: [
    ['You land, I sweep. It works.', 'R: I could land somewhere else.', 'And what would I say at home?'],
    ['You know what falls down from the heights? Receipts.', 'R: Anything good?', 'Nine hundred for a chair. One chair.'],
    { say: ['I swept at the foot of Tenfold, after. Nine weeks. I kept a jar of it.', 'R: Why?', "Somebody ought to have kept something. There's a man in Dovetail, on the bench. His boy worked there. I don't have the face for it."], favour: { kind: 'carry', to: 'anselm', what: 'a jar, for Anselm in Dovetail' }, then: ['From who?', 'R: Yusra. She sweeps the market.', "It's mostly plaster, this.", 'R: I know.', "He'd have laughed. He couldn't plaster to save his...", '...', "No. Well. He couldn't."] },
    ['Did he take it?', 'R: He put it next to him on the bench.', 'Good. Lift your feet.'] ] },
  marek: { name: 'Marek', place: 'Halyard Market', look: { build: 'broad', parts: { head: 'sam', hair: 'beanie', top: 'work', bottom: 'trousers', shoes: 'boots' }, colours: { top: [.11, .135, .062] } }, talks: [
    ["You won't know me.", "R: Marek. You were nineteenth. You'd lost a boot.", "...I've still got the other one."],
    ["Everything's up two since Tuesday.", 'R: What happened on Tuesday?', 'I put it up two.'],
    ["The Choir came for my lamp. I said take it, it's been broken since spring.", 'R: Did they?', 'They mended it first.'],
    ["My girl's got a job in the heights. She says the rain doesn't reach.", 'R: It starts higher up than that.', 'I know. I let her have it.'],
    ['She came down on Sunday. Stood just there, face up, getting soaked.', 'R: Did she say anything?', 'She said two is too much for leeks.'] ] },
  sunniva: { name: 'Sunniva', place: 'Halyard Market', look: { build: 'elder', parts: { head: 'noor', hair: 'bun', top: 'raincoat', bottom: 'skirt', shoes: 'boots' }, colours: { top: [.135, .05, .095] } }, talks: [
    ['Whistle? Keeps the Choir off.', 'R: Does it work?', 'Have you been hit since you stood here?'],
    ["You blow just behind the beat and they get a stitch.", 'R: Who told you that?', 'My hips. Forty years of dance halls.'],
    ["You don't sleep.", 'R: I do. Mornings.', "That's lying down with the light on."],
    ['Here. A whistle. No charge.', "R: I'd feel silly.", 'Yes. That is the other thing it does.'] ] },
  pim: { name: 'Pim', place: 'Halyard Market', look: { build: 'child', parts: { head: 'pip', hair: 'bob', top: 'raincoat', bottom: 'trousers', shoes: 'boots' }, colours: { top: [.045, .17, .175] } }, talks: [
    ['Are you allowed up this late?', "R: It's my job.", "That isn't what I asked."],
    { say: ["My kite's on a roof. It isn't stuck. It's resting.", "R: I'll see if it's rested."], favour: { kind: 'fetch', near: [66, 0, -110], thing: 'kiteling', what: "Pim's kite" }, back: ['It says thank you.', 'R: Does it?', "It's shy."] },
    ["I'm going to be you. Or a dentist.", 'R: Dentist.', "That's what everybody says."],
    ['If I fall off something, do I have to call? Or do you just come?', 'R: I just come.', "Good. I'm not very good at calling."] ] },
  anselm: { name: 'Anselm', place: 'Dovetail', at: ['bench', -63.8, 25.2], look: { build: 'elder', parts: { head: 'abe', hair: 'thin', top: 'work', bottom: 'loose', shoes: 'low' }, colours: { top: [.150, .150, .155] } }, talks: [
    ["I'm not waiting for anybody. People keep asking.", "R: I didn't ask.", 'No. Sit down.'],
    ['You can see where it was from here. That is not why I sit here.', 'R: Why, then?', 'The bench.'],
    ['He sent me the menu every day. What they had on nine. Soup, mostly.', 'R: I had some once. It was terrible.', '...He said that too.'],
    ['A pigeon has started coming. It walks exactly like my sister.', 'R: Is that nice?', 'She owes me money.'] ] },
  nessa: { name: 'Nessa', place: 'Orrery Street', at: ['bench', 106.9, 48.2], look: { build: 'curvy', parts: { head: 'mira', hair: 'scarf', top: 'raincoat', bottom: 'trousers', shoes: 'low' }, colours: { top: [.028, .045, .10], hat: [.33, .30, .25] } }, talks: [
    ['Is the eleven-forty early or late?', "R: It's ten past twelve.", 'So it could still be either.'],
    ['I drove that line. Nineteen years. Do you know what you see from the front of a tram?', 'R: Track.', 'Track.'],
    ['You flew along beside us once. I rang the bell.', 'R: I heard it.', "You're not supposed to ring it for that. I rang it twice."],
    ["They've put a machine in the cab. It is never late.", 'R: You sound annoyed.', 'It never waits for anybody running, either.'] ] },
  ivo: { name: 'Ivo', place: 'Kite Row', at: ['stall', -90.2, 95.7], look: { build: 'average', parts: { head: 'sam', hair: 'short', top: 'apron', bottom: 'loose', shoes: 'low' }, colours: { top: [.085, .060, .130], accent: [.42, .33, .12] } }, talks: [
    ['You are the reason nobody buys kites.', 'R: Sorry?', 'They see one with a man on it. It ruins them for the small ones.'],
    ["What's yours strung with?", "R: There's no string.", "Then it isn't a kite. It's an argument."],
    ["Sold one today. Grown woman. Didn't ask the price. Went off down the steps like somebody was timing her.", 'R: Good day, then.', 'Best since the roofs were shut.'],
    ['I made one like yours. For the window. Three ribs a side.', 'R: Does it fly?', 'It goes where it is needed and it lands on my nephew.'] ] },
  greta: { name: 'Greta', place: 'Underlamp', at: ['bench', -120.1, -124.6], look: { build: 'average', parts: { head: 'noor', hair: 'bob', top: 'raincoat', bottom: 'trousers', shoes: 'low' }, colours: { top: [.36, .33, .29] } }, talks: [
    ['You bring them in with both shoes on. I wanted to say.', 'R: I check.', "It matters. They wake up and look for their shoes."],
    ["I've four on the ward tonight who breathe in time. We put them in separate rooms.", 'R: Did it help?', 'No. But one of them cried on the wrong beat this morning. We had cake.'],
    ['When did you last sleep?', 'R: Tuesday.', 'Which?'],
    ["One of mine asked what you're like. I said, wet.", "R: That's fair.", 'She said she had pictured somebody drier.'] ] }
};
// ---- everybody else. A pool is used when what it needs is so; the pools that fit a moment come before the ones that always fit
export const POOLS = {
  wet: ['It has stopped raining twice this year. I was indoors both times.', "They say it's drier on the other side of the canal. They've said that since I was born.", 'My umbrella has a hole in it. I stand under the rest.', 'Good night for it. No idea what.', "It's not the wet. It's the being told about it.", 'This is the light rain. We have names for the others.'],
  dry: ['I only came under here for a minute. That was at nine.', "It drips just there. Everybody finds out for themselves.", 'I like the noise on the roof. At home it comes through.'],
  tenfold: ['My cousin was on six. He tells it as if it were about somebody else.', "They've put a fence round Tenfold with a picture of Tenfold on it.", "At nine o'clock we still stop. Eight seconds. Nobody decided it.", 'I signed the letter about the hearing. We got a card back. It had a flower on it.', 'You went up when the others went home. That is all I know about you. It is enough.'],
  prices: ['A pear is four now. It was a small pear.', 'Meridian wants rent for the shade its road makes. For the shade.', "I bought half an onion. She wrapped it as if it were a whole one. I nearly cried, and not from that.", "They charge for the lift up to the heights. Down is free. Make of that what you like.", 'I paid the lamp fee twice. Once by mistake, and once because they liked it.'],
  him: ["You're shorter from here.", "My mother lights a candle for you. She lights one for the bins too. Don't let it go to your head.", 'Do the wings get cold?', 'I had a bet on you being two people.', "You've a leaf on your shoulder. No. Leave it. It suits you.", 'My son has you on his wall. You are green. He only had green.', 'I waved once. You were busy. I just wanted you to know it was me.', 'Halflight, is it? I would have gone with something longer.'],
  dark: ['Mind the step. There is a step. There used to be a step.', "I know my way in the dark. It's other people who don't know mine.", 'Everybody whispers when the lights go. Have you noticed? As if it could hear.', 'I count the doors. Forty-one is mine. Forty-two has asked me to stop.'],
  relit: ["There they are. I'd forgotten that one was green.", 'I said they would come back. I say it every time. One day I will be wrong, and then nobody will be able to see my face.', 'Ah. There goes my excuse for not reading it.'],
  fight: ["I was going to help. I had a spoon.", "They fall down all together, don't they? It's nearly polite.", 'My heart is still going. Listen to it. No, don\'t, that is odd.', 'One of them is my dentist\'s boy. Go easy on the hands.', "I hid behind the leeks. I'd do it again."],
  old: ['I danced on this square when it had a roof of stars. It leaked then, too.', "At my age you don't fall. You have a fall. It gets an article.", 'I knew your suit when it was a drawing. The canteen had it on the wall.', "Everyone asks if I'm warm enough. Nobody asks if I'm bored."],
  child: ['Can you carry a cow?', "I'm not tired.", "I saw you yesterday! You didn't see me. I was hiding.", 'My tooth came out. Do you want to see it?', 'Why does it glow there?', 'How do you wee?'],
  vendor: ['Fresh this morning. It was a long morning.', "Take one. Go on. You've got to have something in your hands or people think you're here for them.", 'If you are going to stand there, stand there like a customer.', "I've sold more since you started. People come down to look up, and then they are hungry."],
  cook: ['Steam is good for the skin. I am sixty-three.', "Don't look in the pot. It loses heart."],
  server: ['Table four wants to know if you are real. I said I would ask.', "I've carried nine bowls at once. That was my catch of the year."],
  courier: ["I'm four minutes late and it's nine flights up. You wouldn't be going that way?", 'I run these roofs too, you know. You never say hello. You are usually above me.', "It says fragile. It's been humming since Eelgate."],
  sitting: ['Pull up a stool. They are all wet, but some are used to it.', 'I sat down in the spring.', 'We are on the good hand now, so talk quietly.'],
  music: ['He knows four songs. It takes you a year to notice.', "I don't dance. This is my leg."],
  listener: ['Shh. This is the bit.'],
  place: ["You're in %. People say it like an apology.", "Been in % all my life. Well. Not yet.", "Nobody comes to % by accident. You did? Well, then."],
  any: ['Evening.', 'Mind how you go. Or whatever it is you do.', 'I was just saying to nobody in particular.', 'You smell like a struck match.', "If you see my sister, I'm not in.", 'I lost a glove here in March. I come back and check.', 'There is a cat on Moth Lane that is paid by two different fishmongers.', 'Do you ever just walk? You should. It is slower, but there is more of it.', "I've been meaning to have a proper think. Not tonight, though.", 'Left at the lamp, they told me. Which lamp? This is Lantern Ward.', 'I talk to the vending machine on the corner. It owes me.']
};
export const REPLY = ["R: I'll let you get on.", 'R: Good to know.', 'R: Look after yourself.', 'R: Fair enough.', 'R: Night.', "R: I'll keep an eye out."];
export const THANKS = ["I couldn't move. Then you were there. That's all. Thank you.", "Halflight. Thank you. I had a longer one, but it's gone.", 'My knees are still going. Thank you. They thank you as well.', "They'd have had my lamp. It was my father's. Thank you.", "I won't forget it. I forget most things.", "You didn't have to come down here. Everyone would have understood. Thank you."];
export const SAVED = ["You had me by the coat. Last time. I'm %, by the way. I didn't say.", "It's me. From before. The falling one. I'm %. I've bought better shoes.", "I wanted to say it standing still. Thank you. I'm %.", "I'm %. You caught me and I apologised. I've thought about that a lot. I meant thank you."];
export const NAMES = ['Henrike', 'Tobi', 'Marisol', 'Oyelaran', 'Jun', 'Petra', 'Samir', 'Wilhelmina', 'Dov', 'Akua', 'Leszek', 'Imelda', 'Rook', 'Thandi', 'Casimir', 'Yuki'];
// said to each other, not to him: overheard in passing
export const OVERHEARD = ["...so I said, if it's fixed, why is it on fire?", '...no, the other Tuesday...', "...and that's when we stopped having a balcony.", "...she can't be a hundred. She was ninety last time.", '...two spoons of it, and I could hear the sea.', "...he isn't lost. He just doesn't know where we are.", "...it's a very good lift. It just doesn't stop.", '...I liked it better before they improved it.', "...put it in writing, she said. So I wrote 'it'.", '...which is why the goose lives with us now.'];
export const HAWK = ['Leeks! Leeks with a past!', "Lamp oil, wicks, matches, and I don't want to know why!", 'Two for five! Three for eight! Do the sum at home!', 'Eels! Most of them quite calm!', 'Last ones! These are always the last ones!', "Umbrellas! Nearly round!"];
