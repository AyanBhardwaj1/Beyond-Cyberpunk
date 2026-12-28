// Every word of the side stories, in the order they are heard. The story writer may change anything in here; the code only knows the keys.
// Where a value is a list of lists, each inner list is one exchange. {street} is replaced by the name of the street.
export const WORDS = {
  // 1. Teo went up for the cat. The cat came down.
  cat: {
    call: ["Teo: Blackline. This isn't an emergency.", "Teo: I'm only letting you know where I am. I'm on the crane.", 'Reid: Which part of it?', 'Teo: The far part.'],
    near: ["Teo: Don't come up fast. It moves when you come up fast."],
    arrive: ["Reid: Where's the cat?", 'Teo: It came down. About an hour ago. It used the ladder.', "Reid: There's a ladder?", 'Teo: There is on the way up.'],
    up: ["Teo: This is where you say it.", 'Reid: Hold the strap, not my neck.', "Teo: I've heard you say that every night for years. It's different from in here."],
    round: [["Teo: That's my window. That's my lamp. I left it on.", 'Reid: You always do. I steer by it.'], ["Teo: That's the market? It sounds so much bigger."], ["Teo: That's her last one. Where she used to stop.", 'Teo: Oh.', 'Teo: You can see all of them.']],
    down: ['Teo: Do not say anything.', 'Reid: It walked home by itself.', "Teo: Yes. Well. So have I. Once."],
    after: ["Teo: It's asleep on the switchboard. I'm calling it Overtime."],
    // he sets him down somewhere else, or lets go of him
    slip: ["Teo: Ah. Ah. That wasn't the strap. That was not the strap."], wrong: ["Teo: This is a very nice roof. I don't live on it."],
  },
  // 2. Ilo wanted to walk to the sea. Four evenings. She counts less each time, and at the end nobody does
  sea: {
    1: {
      see: ["Teo: She's at the bottom of the Long Cut. She's been standing there an hour. I don't think she knows which way."],
      talk: ['Maren: Which way is it?', 'Reid: Follow the water. It knows.', "Reid: I could have you there in four minutes.", 'Maren: He wanted to walk.'],
      walk: [['Maren: What do I do with my feet?', 'Reid: Whatever they like.', 'Maren: They like ninety-six.', "Reid: Then we'll be early."], ['Maren: He drew me a map once. It was a line, with a fish at the end.']],
      part: ["Maren: That's enough for now.", 'Reid: Same place next time?', 'Maren: No. This place next time.'],
    },
    2: {
      see: ["Teo: She's got as far as the market. Nobody's said a word. They've all just stepped back."],
      talk: ["Maren: They've gone quiet.", "Reid: They're making room.", 'Maren: For me, or from me?', "Reid: Walk. We'll find out."],
      walk: [['Reid: Step. Puddle. Step.', "Maren: You needn't go in front.", "Reid: It's dark there.", 'Maren: I know. I did that.']],
      // somebody at a stall. No name, and it is the only thing anybody says
      gift: ["Woman: Here. It's draughty, down at the end."],
      part: ['Maren: She gave me a scarf.', 'Reid: I saw.', "Maren: Her husband was on nine. She didn't say so. I know all their names."],
    },
    3: {
      see: ["Teo: She's at the nets. She's stopped. There's a wall."],
      talk: ['Maren: Is this it?', "Reid: It's the harbour.", "Maren: It's got a wall round it.", "Reid: The sea's behind the wall.", 'Maren: Of course it is.'],
      walk: [["Reid: There's a gate behind the nets. It only looks shut."], ['Maren: Can you see it from up there?', 'Reid: Yes.', "Maren: Don't tell me."]],
      part: ["Maren: It's straight on from here. I'd like to do the last bit myself.", "Reid: I'll be about.", 'Maren: Up there. You promised him.'],
    },
    4: {
      see: ["Teo: She's nearly at the end. I'll keep the line clear."],
      // he flies over and waves. Nobody speaks before she has lifted her hand
      wave: ["Maren: It's bigger than he said."],
      part: ['Reid: Shall I take you back?', "Maren: No. I'll walk. I know the way now."],
      after: ["Teo: What's her pace?", "Reid: I don't know. I wasn't counting."],
    },
  },
  // 3. What Line 1 took is brought back by Line 1. Marrable speaks only through the announcements
  streets: {
    call: ["Marrable: This is a service announcement. Line 1 would like a word with the gentleman who was on the roof."],
    start: [["Marrable: Good evening. This is Line 1, calling at the streets we owe.", 'Marrable: There are seats. I know. I only mention it every time.'], ['Marrable: Line 1. Three more tonight. Please stand clear of the dark.'], ["Marrable: Line 1. The last three. I've had the brass polished."]],
    street: [
      'Marrable: {street}. Change here for being able to see your own feet.',
      'Marrable: {street}. We apologise for the delay. We is me.',
      "Marrable: {street}. Mind the puddle. You couldn't have known about it a minute ago.",
      'Marrable: {street}. There is a lady at a window. Good evening, madam.',
      'Marrable: {street}. Thirty-one years on this line. I have never once looked up here.',
      "Marrable: {street}. We came through at a hundred and thirty-two. It's nicer like this.",
      'Marrable: {street}. Someone has put flowers on the rail. We will wait while someone moves the flowers.',
      'Marrable: {street}. Would the gentleman on the roof like a seat? No. Very good.',
      'Marrable: {street}. Last one. Thank you all for being so patient about it.'],
    part: [['Marrable: That is three. I shall need a sit-down. I am sitting down. A different one.'], ['Marrable: That is six. A child waved. I have made a note of it.']],
    end: ['Marrable: This tram stops here.', "Marrable: I'd forgotten the noise the doors make.", 'Passenger: Is it running?', 'Marrable: It is now. Where to?'],
  },
  // 4. Tamsin's brother has come down from Tenfold, and stands at the bottom of his own stairs
  ned: {
    see: ["Teo: There's a lad outside a front door. He's been about to knock since ten."],
    ned: ['Ned: She said she would kill me.', 'Reid: When?', 'Ned: In spring.', "Ned: She isn't in. I checked. She's on the roof. She's always on the roof."],
    ask: ['Reid: Can you climb?', 'Ned: I was on nine floors with no walls.', 'Reid: Then you can climb.'],
    tamsin: ['Tamsin: No.', "Ned: I haven't said anything.", "Tamsin: No, though.", 'Ned: Mum still do the thing with the potatoes?', "Tamsin: Come and find out. If you can keep up."],
    run: ['Tamsin: Left foot! Your other left!', 'Ned: Who taught you this?', "Tamsin: Nobody. You were out.", "Tamsin: That one's loose. Not that one. That one.", 'Ned: You could have said!', 'Tamsin: I did say!', "Ned: I'm not counting. Tam. I'm not counting."],
    caught: ['Ned: You did that last time as well.', "Reid: You were quieter last time."],
    fell: ["Tamsin: Has he got you? He's got you. Good. I'm winning."],
    home: ['Tamsin: Wipe your feet.', 'Ned: Tam.', "Tamsin: Potatoes. Go on. I'm right behind you."],
    missed: ['Teo: ...He\'s all right. He\'s in an awning. He says he\'d like to try again when his knees have stopped.'], after: ['Teo: Did he knock?', "Reid: She opened it before he could.", 'Teo: Good. I had a form ready. I hate that form.'],
  },
  // windows that signal back. Three: I am here. Two: are you all right? One: no. The rescue crews taught it to the schools, long ago
  goodnight: {
    hint: ["Teo: There's a window behaving oddly near you. On, off, on. I'd say a loose plug, but it can count."],
    1: { see: ['Reid: Three. A gap. Three.', "Teo: That's a loose plug.", "Reid: That's the crew sign. Three means I'm here."], wrong: 'Teo: I think it wants three.', yes: ['Teo: It answered. Who on earth taught them that?', 'Reid: We did. First year. We went round the schools.', 'Teo: I remember. You were told to bring biscuits.'], off: ['Teo: Oh dear. Somebody bigger has come in.', 'Reid: Past their bedtime.', "Teo: It's past everybody's bedtime."] },
    2: { hint: ["Teo: Your loose plug's awake again. Three, a gap, three. It's being very patient."], see: ['Teo: Your window is up again.'], ask: ['Reid: Now I ask. Two is, are you all right?'], no: ['Teo: One. Just the one. What is one?', 'Reid: One is no.'], up: ["Teo: They're pointing. The whole house is pointing.", 'Reid: At the roof.'],
      talk: ['Resident: They told on me. With the good lamp.', 'Reid: About six windows told on you.', "Resident: I'm not doing anything stupid. I took mine off, is all. It's loud indoors, when you take it off. Everybody's a bit early or a bit late.", 'Reid: That was me for about a week.', 'Resident: And then?', 'Reid: Then you start to know who it is. By the feet.'],
      end: ["Resident: That's my sister on the stairs. She drags the left one.", "Reid: Tell her you're here. It's three."], done: ['Teo: Three. Oh, well done. Whoever you are.'] },
    3: { hint: ["Teo: If you're going home past that window of yours, go slowly. I'm only saying."], see: ['Teo: That whole street has gone out. I did not touch it.', 'Reid: There is one on.'], yes: ['Teo: There. And there. Reid, they are all doing it.', 'Reid: Good night, then.', 'Teo: That top one is not facing you, you know. That one is facing the van.', 'Reid: So answer it.', "Teo: I've only got a kettle.", 'Reid: Does it have a light?', 'Teo: ...It has a light.'] },
  },
  // chalk on a long wall. Below, the thirty-one he carried; above, the ninth floor. Before mission 7 nobody says the number of the upper row, or what became of them
  wall: {
    1: { hint: ["Teo: There's somebody on their knees in Ashlar Side, chalking a wall. In this rain. I'd call it vandalism, but they're being very neat."], talk: ["Resident: Mind the wall. It's wet, the rain has had half of it.", 'Reid: What is it?', "Resident: Bottom row's us. One stroke each. I'm that one. Bit crooked.", 'Reid: You had a birdcage.', 'Resident: You said leave it. I said no. You took the cage first.'], go: ['Resident: It shows up better when you go past. Quick, mind. I think it is something in the chalk.'], slow: ["Resident: Quicker than that. You weren't this slow when it mattered."],
      lit: ['Resident: Thirty-one. There we are.', 'Reid: And the top row?', "Resident: Top row's the ninth floor. We don't do that one out loud.", "Resident: It never lights. I've tried a torch.", "Reid: It's probably too high up.", 'Resident: Yes. I expect that is it.'] },
    2: { hint: ["Teo: That chalk wall in Ashlar Side. Somebody's standing in front of it with their arms folded, looking up. They've been looking up for a while."], talk: ["Resident: The rain had the top row. Tuesday. I can do ours, but I can't reach that one any more.", 'Reid: Give me the chalk.', "Resident: You don't have to do them all tonight.", 'Reid: How many is all?', 'Resident: You know how many.'], half: ['Teo: You are writing on a wall.', 'Reid: Yes.', "Teo: I'll count with you, then. That was twenty."], done: ["Reid: That's all of them.", 'Resident: You never looked at the bottom row once.', 'Reid: They went home.'] },
    3: { hint: ["Teo: There are people at the chalk wall tonight. Somebody's reading something out. I've turned the radio down, to hear."], talk: ['Resident: Forty. We read them out now. All the names. It takes about as long as a tram does.', 'Resident: There was a woman here, all evening. She did the top row again, from one end to the other. Never counted out loud.', 'Reid: Grey coat?', "Resident: I don't know. She had chalk on it by then.", 'Resident: Go past it, will you? I want to see something.'], lit: ['Resident: Oh.', "Teo: I can see that from the van. What is that? It's like somebody underlined the ward.", "Reid: That's everybody."] },
  },
  // somebody in a call box who says the door is stuck
  callbox: {
    hint: ["Teo: Someone's rung dispatch from a call box near you. They say the door is stuck. They don't say it very loudly."],
    talk: ['Resident: The door is stuck.', 'Reid: How long have you been in there?', 'Resident: What time do the trams stop?', 'Reid: Midnight.', 'Resident: Which midnight?'], choose: ["Resident: You could stand there a bit. If you're not needed anywhere.", "Teo: Reid. That door opens outwards. There's nothing in front of it.", 'Reid: I know.'],
    wait: ['Resident: My sister went off with them on Sunday. She counted on the stairs, and I counted with her. Just to keep her company.', "Resident: I got as far as the street. Then I noticed I hadn't stopped.", "Resident: It's better in here. You can hear the rain and it doesn't do it in time.", 'Reid: No. It never does.', "Resident: You're not going to say anything clever?", 'Reid: I thought I would get wet.'],
    out: ["Resident: It wasn't stuck.", 'Reid: No?', "Resident: You're soaked.", "Teo: They're out. You stood in the rain and did nothing at all. I'm writing that down as a rescue."],
    loud: ['Resident: I was nearly ready!', "Teo: Well. The door's open. The door is over there, in fact."], left: ["Teo: They've put the phone down. They're still in there."],
    after: ['Resident: I walk past it now. I knock, just to be polite.'], broken: ['Teo: They have moved to the next call box. That one has no door to break.'],
  },
  // a letter in three sheets, from a daughter to her father. Edda threw nothing: the wind did it
  letter: {
    hint: ["Teo: There's paper going past my window. That isn't litter. Somebody's numbered it."],
    two: ["Reid: Page two. 'And another thing.'"], three: ["Reid: Page three. 'So that is really all I wanted to say about the ladder.'"], itself: ["Teo: That one's delivering itself."], one: ["Reid: Page one. 'Dad. Don't get up.'"],
    choose: ["Teo: There's a woman on a roof by the Long Cut holding an empty envelope. And there's an address on the back of page one, over the glove shop. Four streets.", 'Reid: So which of them gets it?', "Teo: I answer telephones. Don't ask me."],
    her: ["Edda: That's mine.", 'Reid: It says Dad.', "Edda: I hadn't decided. I was up here deciding, and then it went.", 'Reid: It came down in the wrong order.', 'Edda: Is it any good?', "Reid: Page two's strong.", "Edda: I'll take it round myself. Don't look at me like that. I will."],
    dad: ["Corin: We're shut.", 'Reid: Post.', "Corin: At this hour? Read it to me, would you. I can't see a thing without my glasses.", "Reid: They're on your head.", 'Corin: ...Read it to me anyway.', "Reid: 'Dad. Don't get up. This isn't about the ladder.'", "Reid: Page two. 'It is a bit about the ladder.'", "Reid: 'You said not to come back without it. That's a year ago, and it's four streets.'", 'Corin: Five.', "Reid: 'You will say five.'", 'Corin: Is there an answer wanted?', "Reid: She's put a stamp in."],
    // the next time. He went to her, with the ladder (climbed). Or she went to him, with more pages (sat)
    climbed: ["Teo: Someone's rung about a man going up the outside of a house by the Long Cut. They say he stops at every floor to get his breath back."], sat: ["Teo: There are two people sat outside the glove shop at this hour, with a great deal of paper. I thought you'd want to know."],
    ladder: ["Edda: Dad. There are stairs.", "Corin: I wasn't sure you'd open the door.", "Edda: So you climbed four floors up the outside of a house.", "Corin: It's a good ladder. That's all I ever said about it."],
    step: ["Edda: 'And another thing.'", 'Corin: How many pages is it?', "Edda: It was three. I've put some in.", "Corin: I'll get my glasses.", "Edda: They're on your head."],
  },
  // two people hang from two roofs, eighty metres apart
  both: {
    two: ["Teo: Two. Two at once. One over Pewter Rise, one over Thimble Court. Reid, I have only got the one of you."], missed: ["Teo: They're all right. There was a cart full of nets. I didn't see that coming, and neither did the nets."],
    other: ['Teo: The other one. Reid. The other one.', 'Reid: I know. I know.'],
    sheet: ["Neighbour: Careful, you're standing on the hem.", '{who}: They had a bed sheet.', "Neighbour: Two. I'd sewn them together. We've watched how you do it.", "Reid: You bend your knees, when... You did it wrong.", "{who}: I'm fine.", "Reid: You did it wrong, and it worked.", "Neighbour: Go home, love. We'll do this street."],
    again: ["Teo: Somebody near you would like a word about a bed sheet. They wouldn't say more. They did say it was clean."],
    later: ["{who}: You went to the other one first.", 'Reid: Yes.', "{who}: I'd have been cross, but I had an excellent view of it.", "Neighbour: It hangs by the door now. There's a list. I'm Tuesdays.", 'Reid: It is Tuesday.', "Neighbour: Then move along. You're in the way of it."],
  },
  // one socket and two cables
  cell: {
    hint: ["Teo: There's an argument on the Cut, by the lock. Two people, one socket. I said I'd send somebody with opinions."],
    again: ["Teo: Those two at the lock have stopped arguing. That worries me more than the arguing did."],
    talk: ["Halla: One socket. That's what the tower left us.", "Halla: I've six people asleep over a cellar, and the water is on the fourth step.", "Sorley: And I've a boat still out. If that lamp's dark they'll find the lock with their faces.", "Reid: I've got one cell.", "Halla: Then it's easy.", "Sorley: It's very easy.", "Reid: That's what worries me."],
    pump: ["Halla: Listen to that. Horrible, isn't it? Lovely.", "Sorley: No. You're right. Six is more than one.", "Sorley: I'll take a torch down. I've got arms."],
    lamp: ["Sorley: There. They'll see that from the Basin.", "Halla: No. You're right. It's only water.", "Halla: I'll go and wake them. They'll want their shoes."],
    after: { pump: ['Sorley: They came in at four. I stood here and waved.', 'Reid: All night?', "Sorley: It's a long boat. It wanted a lot of waving.", "Halla: I brought soup down. Don't write that anywhere."], lamp: ["Halla: They're all out. Nobody's wet but the cellar.", 'Reid: Where did they sleep?', "Halla: On his boat. All six. He says they snore in the wrong order.", "Sorley: I said till Thursday. I didn't say which."] },
  },
  // a night nurse. The only person in the ward who asks him for less light
  nurse: {
    hint: ["Teo: There's a night nurse on Candle Rents asking who's in charge of the street lamps. I said nobody is. They said, then you'll do."],
    talk: ["Nurse: You're the one who turns them on.", 'Reid: Usually.', "Nurse: Can you do it the other way round? I've four beds up there, and nobody has slept since Sunday. They lie and look at that sign. On, off. In time."], go: ["Nurse: All of it, if you can. The big one as well."],
    dark: ['Nurse: Oh. Listen to that.', "Reid: I can't hear anything.", 'Nurse: No.', "Nurse: Now I can't read my own labels. Come round with me. A little light. Not that one. Littler."],
    door: [["Nurse: Number one. Counts buttons. Asleep, on button nine."], ['Nurse: Two. Snores in five-four. Thank heaven.'], ['Nurse: Three was on Tenfold. Asks me every night who it was that carried her down.', 'Reid: What do you tell her?', "Nurse: I say, go to sleep, I'll ask him if I see him. Hold it a bit lower."], ["Nurse: And four is mine. I get it at six."]],
    end: ["Nurse: Leave it off, would you? This one street.", "Reid: People will complain.", 'Nurse: Then they can come and complain here. Quietly.'], after: ["Teo: Somebody's rung to say Candle Rents is dark. I told them it's asleep."],
  },
  // two of the Choir who would like to be beaten, please, so that they can go home
  actors: {
    hint: ["Teo: There's a fight near you that's been going on for ten minutes, and nobody's been hit yet. They keep stopping to discuss it."],
    talk: ['Choir: No, you come in on three. I come in on four.', "Choir: I came in on three. You weren't there.", 'Choir: ...', "Choir: He's behind you.", 'Choir: Oh, thank goodness. Are you going to hit us?', 'Reid: I was going to ask what you were doing.', "Choir: We heard the report. We want to go home. You can't just go home. But if we'd been hit...", 'Reid: You want me to hit you.', 'Choir: Not the face. He has a thing on Sunday.'],
    begin: ['Choir: From the left! No. My left!'], down: ['Choir: Ow. Was that it? That was quite good.', 'Choir: Shh. You are out cold.', "Choir: I've got my hand in a puddle."],
    real: ["Teo: Three more, coming round the corner. Those ones haven't read the script.", 'Reid: Stay down.', "Choir: I'm unconscious."],
    won: ['Choir: Is it over?', 'Reid: You can get up.', 'Choir: You tripped one. I saw you. You are meant to be out.', 'Choir: He was standing on my hand.', 'Reid: Take the bands off before the bridge. Go home.', 'Choir: What do we say, if they ask?', 'Reid: Say there were six of me.'],
    left: ["Teo: They're still lying there, you know. They're waiting for somebody to say cut."],
  },
};
