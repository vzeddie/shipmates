(function (root) {
'use strict';
// Drives. `w` = what the drive values. Claims and confessions are spoken lines (no surrounding quotes).
const DRIVES = {
  self:    {name:'Self-preservation', lvl:1, prof:1, w:{self:1},
            short:'Wants to come through this comfortable and in one piece.',
            claim:"I look after myself, so nobody else has to.",
            conf:"Truth? I want to get off this ship in one piece. That's all."},
  kin:     {name:'Romantic', lvl:1, prof:1, w:{kin:1, self:.1},
            short:'Devoted to one particular crewmate and puts them above everyone else.',
            claim:"You stick by your own people.",
            conf:"As long as {p} is all right, I'm all right."},
  mission: {name:'Arrival', lvl:1, prof:1, w:{mission:1},
            short:'Wants the ship and cargo delivered, whatever it costs.',
            claim:"Somebody on this ship has to keep their eye on the work.",
            conf:"I want this run finished. Everything else is noise to me."},
  fair:    {name:'Fairness', lvl:1, prof:1, w:{fair:1},
            short:'Wants everyone treated the same and the books kept honest.',
            claim:"Same rules for everyone. That's all I ask.",
            conf:"I can't stand watching some people get more than others."},
  glory:   {name:'Standing', lvl:1, prof:1, w:{glory:1, approval:.2},
            short:'Wants the rest of the crew to see them as essential.',
            claim:"Someone has to step up. Might as well be me.",
            conf:"I want them to need me. Is that so bad?"},
  care:    {name:'Protector', lvl:1, prof:1, w:{care:1, harmony:.15},
            short:'Looks after whoever is struggling most right now.',
            claim:"You look out for whoever is having the worst of it.",
            conf:"Somebody has to look out for whoever's struggling. Usually it's me."},
  curious: {name:'Curiosity', lvl:2, prof:1, w:{curious:1},
            short:'Wants to find out how things work and what is out there.',
            claim:"Aren't you even a little bit interested in what's out there?",
            conf:"I came out here to see things nobody has seen."},
  grudge:  {name:'A grudge', lvl:2, prof:0, w:{grudge:1, self:.1},
            short:'Wants to get even with one particular crewmate.',
            claim:'', conf:"I want {t} to pay for what they did."},
  harmony: {name:'Peace', lvl:2, prof:1, w:{harmony:1, care:.15},
            short:'Wants everyone getting along, and hates open conflict.',
            claim:"Nobody wins a fight on a ship this small.",
            conf:"I just can't bear it when people fight."},
  profit:  {name:'Profit', lvl:3, prof:1, w:{profit:1, self:.2},
            short:'Means to come out of this voyage richer.',
            claim:"I'm here for the pay. Same as everyone.",
            conf:"There's money in this trip, and I mean to leave with some."},
  hide:    {name:'A secret', lvl:3, prof:0, w:{hide:1, self:.15},
            short:'Is keeping something hidden aboard, and must keep it that way.',
            claim:'', conf:"There's something in the hold that's mine. Please leave it be."},
  approval:{name:'Your approval', lvl:3, prof:1, w:{approval:1, glory:.2},
            short:'Wants the captain, you, to think well of them.',
            claim:"Whatever you need, Captain.",
            conf:"I want you to think well of me, Captain. That's all."}
};
const DRIVE_KEYS = Object.keys(DRIVES);

const ROLES = [
  {id:'engineer', name:'Engineer', color:'#d9823b'},
  {id:'cook', name:'Cook', color:'#c9c3b4'},
  {id:'medic', name:'Medic', color:'#4fb3a2'},
  {id:'navigator', name:'Navigator', color:'#5b78c9'},
  {id:'deckhand', name:'Deckhand', color:'#8a9a4f'},
  {id:'quartermaster', name:'Quartermaster', color:'#9a6bb5'},
  {id:'signals', name:'Signals officer', color:'#c25f6b'},
  {id:'pilot', name:'Pilot', color:'#d8b440'}
];
const DUTIES = [
  {id:'coil', name:'Drive coil service', role:'engineer', desc:"The drive coil has been running hot and humming at the wrong pitch, and somebody needs to open it up and get it back in tune before it gives out."},
  {id:'galley', name:'Galley deep clean', role:'cook', desc:"Weeks of grease have built up on the hobs and the extractor hoods, and the pantry shelves are overdue for a clear-out."},
  {id:'med', name:'Medical inventory', role:'medic', desc:"The medical cabinet has gone untouched for a while. Everything in it needs counting, and anything past its date has to come out before somebody needs it."},
  {id:'chart', name:'Star chart update', role:'navigator', desc:"The charts are a few days out of date and the drift is starting to add up, so our position needs working out again from the latest readings."},
  {id:'hull', name:'Hull patching', role:'deckhand', desc:"A seam in the outer plating has started to weep, and it needs patching from outside before it gets worse."},
  {id:'cargo', name:'Cargo hold audit', role:'quartermaster', desc:"The manifest and the shelves in the hold have stopped agreeing with each other, so everything needs counting and the books squaring up."},
  {id:'array', name:'Comms array alignment', role:'signals', desc:"The antenna has drifted a little and messages are arriving broken, so it needs re-aiming and the signal testing."},
  {id:'helm', name:'Helm calibration', role:'pilot', desc:"The steering has gone sluggish and pulls to one side, and the controls need testing and setting up again."},
  {id:'floors', name:'Scrubbing the floors', role:null, desc:"The corridor floors are filthy and need a proper scrub, end to end."},
  {id:'filters', name:'Air filter swap', role:null, desc:"The air filters are clogged and due to be swapped for fresh ones."}
];
const N1 = ['Ad','Bel','Cas','Dar','Es','Fen','Gal','Hol','Iv','Jun','Kes','Lio','Mar','Nev','Os','Pim','Ren','Sab','Tov','Ul','Vey','Wen','Yar','Zo','Bri','Cor','Del','Ema','Fio','Han'];
const N2 = ['a','an','ek','el','en','ia','in','is','o','or','ra','ric','ta','un','wyn','ka','li','mo'];
const QUIRKS = ['Hums while counting.','Keeps a pressed leaf in a pocket.','Names every pipe on the ship.','Apologizes to doors.','Sleeps with boots on.','Collects bolts that look lucky.','Narrates their own cooking.','Draws maps of places that do not exist.','Always sits facing the hatch.','Rereads one letter, again and again.','Talks to the coolant pump.','Folds ration wrappers into birds.','Whistles through their teeth.','Keeps a tally of days on their forearm.','Never finishes a cup of tea.','Knows every star by a made-up name.','Cracks their knuckles before any job.','Laughs a second too late.','Carries a deck of cards with one missing.','Writes lists, then loses them.','Can sleep anywhere, instantly.','Taps the hull twice for luck.'];
const VOICES = [
  ['Wonderful. Another one.','I have seen worse. Not much worse.','Noted, Captain.'],
  ["We'll manage, love.",'Eat something first.','Come on, all of us.'],
  ['Understood. Proceeding.','With respect, Captain.','For the record, I am ready.'],
  ['Is that bad? That sounds bad.','Okay. Okay, okay.','I can help. Probably.'],
  ['Mm.','If you say so.','Fine by me.'],
  ['Ha! Of course it did.','Classic.','Well, that is new.'],
  ["Let's not panic.",'One thing at a time.','Breathe, everyone.'],
  ['Told you.','Nobody listens to me.','Typical.']
];
// Fallback behaviours when an event offers a drive nothing specific. [text, features]
const GENERIC = {
  self:    [['keeps their head down.',{self:1.6,hide:.4}],['slips off early.',{self:1.6,hide:.3}],['finds a seat and stays in it.',{self:1.7}]],
  mission: [['gets back to work.',{mission:1.6,approval:.4}],['checks the gauges again.',{mission:1.6,hide:.3}],['goes over tomorrow\'s jobs.',{mission:1.5,approval:.5}]],
  fair:    [['keeps a careful count of who did what.',{fair:1.6,profit:.4}],["points out who hasn't taken a turn yet.",{fair:1.6}],['makes a note in the margin of the ledger.',{fair:1.4,profit:.5,hide:.3}]],
  glory:   [['tells a long story about a worse trip.',{glory:1.6}],['steps in before anyone asks.',{glory:1.4,approval:.6}],['makes sure to be in the middle of things.',{glory:1.6}]],
  curious: [['asks a lot of questions.',{curious:1.6,fair:.2}],['wanders off to look at something.',{curious:1.6,self:.3}],['takes something apart.',{curious:1.6,mission:.3}]],
  harmony: [['cracks a joke.',{harmony:1.6}],['puts the kettle on.',{harmony:1.5,care:.4}],['changes the subject when voices rise.',{harmony:1.5,hide:.4}]],
  profit:  [['writes down what everything cost.',{profit:1.5,fair:.4}],['asks about the paperwork.',{profit:1.4,mission:.4}],['keeps a spare part, just in case.',{profit:1.5,self:.4}]],
  hide:    [['goes quiet.',{hide:1.5,self:.4}],['keeps near their locker.',{hide:1.6}],['is the last to leave the hold.',{hide:1.6,profit:.3}]],
  approval:[['watches your face before speaking.',{approval:1.6}],['agrees with you, quickly.',{approval:1.6,harmony:.4}],['asks if you need anything.',{approval:1.5,care:.3}]]
};
const HELP_X = ['makes sure {x} gets the easier end of it.','keeps an eye on {x}.','saves {x} a seat.'];
const HURT_X = ['makes a crack about {x} that lands badly.','leaves {x} the worst of the work.','talks over {x}.'];

// How a captain's decision lands, per value. _helpS/_hurtS etc. are relational; _subj applies only to the subject.
const TAGS = {
  spend:{mission:-.4,profit:-.5,self:.4}, harsh:{care:-1,harmony:-1,self:-.8,mission:.4},
  gamble:{curious:1.2,mission:-.5,self:-.4}, safe:{mission:.6,curious:-.6}, detour:{mission:-1.4,curious:.9},
  cheat:{fair:-1.5,profit:1,hide:.3,approval:-.2}, honest:{fair:.9,profit:-.6,hide:-.3},
  warm:{harmony:1.2,care:.4,mission:-.4}, share:{fair:1.2,self:-.3},
  search:{hide:-2.5,fair:.4,self:-.5,harmony:-.6,curious:.3}, order:{approval:.9,harmony:-.4,fair:-.2},
  lenient:{harmony:.7,fair:-.6,mission:-.3}, trade:{profit:1.5,mission:.2},
  rescue:{care:1.2,profit:-.8,mission:-.6,glory:.3}, know:{curious:1.2},
  quiet:{fair:-.6,harmony:.5,hide:.8}, decent:{harmony:.4,hide:.6,fair:.2},
  privacy:{hide:-1.8,harmony:-.6,curious:.8}, selfish:{fair:-1,glory:-.6,harmony:-.3,approval:.2},
  captainGives:{fair:.6,approval:.5,care:.3,glory:-.2},
  favorS:{fair:-1,self:-.3,_helpS:1}, favorO:{fair:-1,self:-.3,_helpO:1},
  burdenS:{fair:-.5,_hurtS:1}, burdenO:{fair:-.5,_hurtO:1},
  creditS:{fair:.6,glory:-.5,_helpS:.6,_subj:{glory:1.5,approval:.5}},
  praiseS:{_subj:{approval:1.8,glory:.8,_base:.4}}, warnS:{_subj:{approval:-1.5,glory:-.8,mission:.4,_base:-.6}},
  grantS:{_subj:{_base:.8,self:.5}}, refuseS:{_subj:{_base:-.8,self:-.4}}
};
const REACT = {
  pos:['nods.','looks relieved.','gives you a small nod of thanks.','seems pleased.','relaxes a little.'],
  pos2:['beams at you.','looks at you with real gratitude.'],
  neg:['frowns.','looks away.','mutters something.','goes very quiet.','sets their jaw.'],
  neg2:['glares at you.','walks out of the room.']
};
const STATIONS = ['Tallow Station','Ferrin Dock','Low Harbor','Ninefold Ring','Cassock Yard','Brine Point','Wexley Spindle','The Lantern','Orrin Exchange','Saltmarsh Ring','Quill Anchorage','Duna Crossing'];

// Event: id, title, text, subjects (0/1/2), choices [label, fx, outcome, tags], responses [text, features, target ('s'|'o'|'x'), flag, allowed choice indices]
const E = (id,title,text,subj,ch,r) => ({id,title,text,subj,ch,r});
const EVENTS = [
E('leak',"The water recycler is leaking","The water recycler has sprung a leak and it's dripping onto the deck plates.",1,[
  ['Replace the seals',{s:-3},"The new seals hold, though they cost you some stores.",['spend','safe']],
  ['Everyone mops by hand',{all:-1},"The stores are untouched, but everyone's back and arms ache by evening.",['harsh','share']],
  ['Leave it overnight',{risk:[.5,-6,"By morning it's a good deal worse.","It seems to hold, to everyone's surprise."]},"You decide to leave it and see what happens.",['gamble']]],[
  ['traces the drip back to the pump housing.',{mission:1.4,curious:1.2}],
  ['chalks a mopping rota on the bulkhead.',{fair:1.8,mission:.5},null,null,[1]],
  ['is in the bunk room when you go looking for help.',{self:1.6,hide:.8}],
  ["promises it'll be fixed by dinner, before looking at it.",{glory:1.6,approval:.8}],
  ["takes {s}'s end of the mopping.",{help:1.1,harmony:.3},'s',null,[1]],
  ['turns the mopping into a race.',{harmony:1.6,glory:.7},null,null,[1]],
  ["asks how you'd like it handled.",{approval:1.6,harmony:.4}]]),
E('fever','Fever in the bunks',"{s} has a fever and has been shivering since breakfast.",1,[
  ['Extra rations for {s}',{s:-3,sub:2},"{s} keeps the food down and starts to look better.",['favorS','spend']],
  ['Rest, normal share',{sub:-1},"{s} sleeps badly but does get some rest.",['share']],
  ['Keep {s} on duty',{sub:-2,s:2},"The work gets done, though {s} pays for it.",['burdenS','harsh']]],[
  ['brings {s} water and stays a while.',{help:1.1,harmony:.4},'s'],
  ['moves their bunk to the far end.',{self:1.7,hide:.5},null,'n'],
  ['redraws the work roster before anyone asks.',{mission:1.3,approval:.7,fair:.6},null,'n'],
  ['asks that sick rations be set once, for anyone.',{fair:1.7,mission:.4}],
  ['asks {s} a lot of questions about the symptoms.',{curious:1.6,care:.5},'s'],
  ['mentions {s} skipped the filter check last week.',{hurt:1,fair:.5,glory:.3},'s'],
  ['asks who pays if the medicine runs out.',{profit:1.5,self:.6}]]),
E('salvage','Drifting cargo pod',"A sealed pod is tumbling past the ship, and it could be full of food. Somebody would have to fly out, match its spin and haul it in.",1,[
  ['Send {s} out to grab it',{sub:-1,risk:[.65,7,"It turns out to be full of tinned food.","It's empty, and the trip was for nothing."]},"{s} climbs into a suit and heads for the airlock.",['gamble','burdenS']],
  ['Stay on course',{},"You watch the pod slide out of sight.",['safe']]],[
  ['checks how much fuel a grab would burn.',{mission:1.4,profit:.6,self:.3}],
  ["double-checks {s}'s suit seals.",{help:1.1},'s',null,[0]],
  ["asks for whatever's inside to be listed before anyone opens it.",{fair:1.5,hide:.6,profit:.4},null,null,[0]],
  ['is suddenly busy at the far end of the ship.',{self:1.6,hide:.6}],
  ['has their face pressed to the window the whole time.',{curious:1.8,glory:.3}],
  ['asks who the pod belonged to.',{profit:1.2,curious:.9}],
  ['starts directing the operation over the radio.',{glory:1.5,mission:.6},null,null,[0]]]),
E('ledger',"The numbers don't add up","The stores ledger says one thing and the shelves say another.",0,[
  ['Search every bunk',{all:-1,s:2},"A few things turn up, but nobody enjoys being searched.",['search','harsh']],
  ['Quietly fix the numbers',{},"You correct the ledger quietly and don't mention it to anyone.",['quiet']],
  ['Put a lock on the stores',{s:-1},"It costs a little, and it feels a lot like an accusation.",['order']]],[
  ['empties their own locker onto the table first.',{fair:1.6,approval:.7},null,null,[0]],
  ['objects to anyone going through their things.',{hide:1.6,self:.9,fair:-.3},null,null,[0]],
  ['asks whether anyone has been going hungry.',{care:1.6,harmony:.4}],
  ['offers to do the search themselves.',{glory:1.1,approval:.9,hide:.7},null,null,[0]],
  ['says the count can wait until the work is done.',{mission:1.4,hide:.6,harmony:.4}],
  ['suggests nobody makes a fuss over a few tins.',{harmony:1.5,hide:.8,self:.3}],
  ['asks what the missing stock was worth.',{profit:1.3,fair:.6}]]),
E('storm','Charged dust front',"A wall of charged dust is sitting right across your route.",1,[
  ['Punch straight through',{all:-1},"The hull rings for hours and nobody gets much rest.",['harsh']],
  ['Go around',{s:-5},"It's the safe choice, but it's slow and it eats into the food.",['spend','safe']]],[
  ['takes the helm without being asked.',{mission:1.2,glory:1,approval:.4}],
  ['straps {s} in before strapping in.',{help:1.1},'s'],
  ['asks that the hard seats be swapped halfway.',{fair:1.6,self:.4}],
  ['is already in the padded seat.',{self:1.8}],
  ['asks whose name is going next to the route decision in the log.',{glory:1.4,fair:.5,approval:.3}],
  ['watches the static crawl across the hull, wide-eyed.',{curious:1.7}],
  ['talks quietly to {x}.',{harmony:1.2,help:1},'x']]),
E('birthday','A birthday',"It's {s}'s birthday, and somebody remembered there are tinned peaches at the back of the pantry.",1,[
  ['Open the peaches',{s:-2,all:1},"There's a lot of laughing, and everyone ends up with sticky fingers.",['warm','spend']],
  ['Save them',{},"You promise everyone a proper celebration once you've arrived.",['safe']],
  ["The tin is {s}'s",{s:-2,sub:2},"{s} eats it slowly, smiling the whole time.",['favorS']]],[
  ['cuts the peaches with real care over the sizes.',{fair:1.6,harmony:.4},null,null,[0]],
  ['keeps an eye on where the tin ends up.',{self:1.7,profit:.3},null,null,[0,2]],
  ['gives a toast that wanders into their own past.',{glory:1.6},null,null,[0]],
  ['gives {s} a little figure twisted from scrap wire.',{help:1.1,harmony:.6},'s'],
  ['forgets to say anything to {s}.',{hurt:.9,self:.4},'s'],
  ['starts the singing, off-key on purpose.',{harmony:1.6,glory:.5},null,null,[0]],
  ['has to be called away from the engine room to join.',{mission:1.4,curious:.5,self:.3},null,null,[0]]]),
E('garden','Mould in the grow bay',"Grey fuzz has started creeping across the greens.",1,[
  ['Burn the bad trays',{s:-4},"It's a real loss, but at least the mould is gone.",['spend','safe']],
  ['Scrub and hope',{all:-1,risk:[.55,5,"The greens recover and you get a small harvest out of it.","The mould wins, and the trays are a write-off."]},"Everyone spends the afternoon scrubbing and hoping.",['gamble','harsh']]],[
  ['seals off the vents within minutes.',{mission:1.5,self:.4}],
  ['keeps {s} away from the spores.',{help:1.1},'s'],
  ['keeps a scraping of the mould in a jar.',{curious:1.8,profit:.3}],
  ['splits the scrubbing into equal sections.',{fair:1.6,mission:.4},null,null,[1]],
  ['develops a cough and keeps their distance.',{self:1.6,hide:.4}],
  ['names the mould and makes it a crew joke.',{harmony:1.3,glory:.8}]]),
E('signal','Weak distress call',"A faint call for help is coming through, and answering it would cost you fuel and food.",0,[
  ['Answer it',{s:-5,risk:[.4,8,"The freighter's crew is so grateful they share some of their stores with you.","When you get there, nobody's around."]},"You bring the ship around.",['rescue','detour']],
  ['Relay it onward',{},"You relay the call to the nearest station and keep going.",['safe']]],[
  ["reads the contract's small print aloud.",{mission:1.1,profit:.9,fair:.4}],
  ["can't stop looking at the radio.",{care:1.2,curious:1}],
  ['wants a show of hands.',{fair:1.3,harmony:.8}],
  ['asks what the crew gets out of it.',{self:1,profit:1.1}],
  ['has the headset on before you decide.',{glory:1.4,curious:.6,care:.3}],
  ['asks what kind of ship sends a call like that.',{curious:1.4,hide:.5}],
  ['waits for you to speak first.',{approval:1.5,harmony:.5}]]),
E('bunk','The warm bunk',"The heater has failed, and only one bunk is still warm.",1,[
  ['Give it to {s}',{sub:1},"{s} sleeps better than anyone has in days.",['favorS']],
  ['Rotate it nightly',{},"Everyone gets a turn in the warm bunk.",['share']],
  ['Spend stores on a repair',{s:-3,all:1},"The repair works and the whole ship warms up.",['spend','warm']]],[
  ['tries to pipe heat from the engine loop.',{mission:1.1,curious:1}],
  ['hands {s} a spare blanket.',{help:1.1},'s'],
  ['writes the names in order on the wall.',{fair:1.6},null,null,[1]],
  ['is found already lying in it.',{self:1.8}],
  ['makes a show of sleeping on the floor.',{glory:1.6,approval:.4}],
  ['suggests everyone sleep in the galley together.',{harmony:1.6,care:.3}]]),
E('shift','Double shift needed',"Somebody needs to watch the drive coil all night.",1,[
  ['Assign {s}',{sub:-2,s:2},"{s} nods and heads off to the engine room.",['burdenS']],
  ['Split it between everyone',{all:-1,s:1},"Nobody gets enough sleep.",['share','harsh']]],[
  ['reads the coil manual cover to cover.',{mission:1,curious:1.1}],
  ['offers to take the worst hours off {s}.',{help:1.2},'s'],
  ["won't agree until the hours come out even.",{fair:1.6}],
  ["explains why they're the wrong person for it.",{self:1.7}],
  ['volunteers where you can hear it.',{glory:1,approval:1.1}],
  ['suggests {s} could use the practice.',{hurt:1,mission:.3},'s']]),
E('trade','A passing trader',"A trader is offering food in exchange for spare parts, though refitting them is heavy work.",1,[
  ['Trade the spare parts',{s:6,all:-1},"The shelves fill up and everyone ends up with a sore back.",['trade','harsh']],
  ['Decline',{},"You keep the parts, and the trader moves on.",['safe']],
  ['Trade for medicine for {s}',{s:2,sub:2,all:-1},"{s} looks much better within the hour.",['trade','favorS']]],[
  ["checks which parts the ship can't do without.",{mission:1.5,fair:.3}],
  ['asks whether the medicine would help {s}.',{help:1.1},'s'],
  ['writes both sides of the deal down.',{fair:1.3,profit:.7},null,null,[0,2]],
  ['asks about buying something for themselves.',{self:1.3,profit:.9}],
  ['has a quiet word with the trader by the airlock.',{profit:1.5,hide:.9}],
  ['haggles loudly, for an audience.',{glory:1.6,profit:.4}],
  ['keeps the trader away from the hold.',{hide:1.6,mission:.4}]]),
E('argument','Raised voices',"{s} and a few others have started snapping at each other over small things.",1,[
  ['Call a crew meal',{s:-3,all:1},"It's hard to keep shouting with your mouth full, and the mood lifts a little.",['warm','spend']],
  ['Order silence',{},"It goes quiet, but it doesn't feel calm.",['order','harsh']]],[
  ["says there's work waiting.",{mission:1.5,self:.3}],
  ['sits beside {s} without saying much.',{help:.9,harmony:.6},'s'],
  ['makes sure each person gets to finish.',{fair:1.2,harmony:1}],
  ['puts on headphones.',{self:1.6,hide:.5}],
  ['steps into the middle of it.',{glory:1.2,harmony:.8}],
  ['keeps bringing it back to {s}.',{hurt:1.1},'s'],
  ['makes tea and a bad pun.',{harmony:1.6,care:.3}]]),
E('cat','Stowaway',"A thin cat has crawled out of the ducting, looking for food.",0,[
  ['It eats with us',{s:-2,all:1},"The cat seems happy with the arrangement.",['warm','spend']],
  ['It hunts for itself',{},"The cat gives you a long, unimpressed look and disappears back into the vents.",['harsh']]],[
  ['asks what it will chew through.',{mission:1.4,self:.3}],
  ['feeds it from their own bowl.',{care:1.4,harmony:.5}],
  ["works out the cat's share of the rations.",{fair:1.5,profit:.4}],
  ['keeps it away from their food.',{self:1.6}],
  ['insists it likes them best.',{glory:1.5,harmony:.4}],
  ['follows it to find out how it got aboard.',{curious:1.5,hide:-.5}],
  ['shoos it away from the hold.',{hide:1.6}]]),
E('inspect','Remote inspection',"The company wants a status report sent tonight.",1,[
  ['Report honestly',{},'You send the real numbers.',['honest']],
  ['Pad the numbers for a bonus drop',{s:4},"A supply drop arrives, though you don't feel great about how you got it.",['cheat']]],[
  ["just wants it sent so it doesn't hold anything up.",{mission:1.5,harmony:.3}],
  ["asks you to mention {s}'s condition.",{help:1.1},'s'],
  ["won't put their name to anything inaccurate.",{fair:1.5,approval:-.3}],
  ['asks how the report affects pay.',{profit:1.3,self:.6}],
  ['adds a paragraph about their own work.',{glory:1.6}],
  ["offers to write it however you'd like.",{approval:1.6,hide:.3}]]),
E('frost','Frozen intake',"Ice has built up and is starting to choke the air intake, and it has to be chipped clear from outside.",1,[
  ['Send {s} to chip it',{sub:-2},"{s} comes back inside shivering, with blue lips.",['burdenS']],
  ['Burn fuel to thaw it',{s:-4},"It costs fuel, but nobody gets hurt.",['spend']]],[
  ['watches the air pressure without blinking.',{mission:1.4,care:.4}],
  ["helps {s} check their gloves before they go out.",{help:1.4,glory:.3},'s',null,[0]],
  ['suggests drawing straws.',{fair:1.6}],
  ['mentions an old shoulder injury.',{self:1.7}],
  ["describes how they'd have done it.",{glory:1.5}],
  ['agrees {s} is the natural choice.',{hurt:.9,approval:.5},'s'],
  ['wants a look at the ice crystals.',{curious:1.6}]]),
E('music','The old radio',"Somebody has managed to get the old radio working again.",1,[
  ['Take the evening off',{all:1,s:-1},"There's some truly bad dancing, and plenty of laughing.",['warm']],
  ['Keep working',{s:2,all:-1},"The music plays on to an empty room while everyone works.",['harsh']]],[
  ['keeps one eye on the gauges.',{mission:1.4,hide:.4}],
  ['pulls {s} up to dance.',{help:.9,harmony:.7},'s',null,[0]],
  ['keeps a queue for choosing songs.',{fair:1.5,harmony:.3},null,null,[0]],
  ['takes the best chair.',{self:1.7},null,null,[0]],
  ["puts on a show for everyone.",{glory:1.7},null,null,[0]],
  ['opens the radio up to see why it works.',{curious:1.6}],
  ['turns it up whenever voices rise.',{harmony:1.5},null,null,[0]]]),
E('suit','One good suit',"Only one of the pressure suits passes its safety check.",1,[
  ['Repair the others',{s:-4},"Everyone can go outside again if they need to.",['spend','share']],
  ['{s} keeps the good one',{sub:1},'{s} looks relieved.',['favorS']]],[
  ['counts every patch kit aboard.',{mission:1.3,fair:.5}],
  ['makes sure {s} knows how it seals.',{help:1.1},'s'],
  ["says the suit belongs to whoever's outside.",{fair:1.5,mission:.4}],
  ['tries it on, for size.',{self:1.5,curious:.4}],
  ['offers to be the only one who goes outside.',{glory:1.4,approval:.6}],
  ['mentions what a suit like that goes for at port.',{profit:1.6}]]),
E('nav','Shortcut',"There's a lane through the debris field that would save several days of food, if you can get through it.",1,[
  ['Take the shortcut',{all:-1,risk:[.6,7,"It works, and you save days of food.","Debris blocks the lane and you have to go the long way round after all.",-3]},"Everyone's knuckles go white as the ship slips through.",['gamble']],
  ['The long way',{s:-2},"It's slow and dull, but it's safe.",['safe']]],[
  ['plots the lane twice.',{mission:1.4,approval:.3}],
  ["asks whether {s} is up to it.",{help:1.1},'s'],
  ['wants everyone to agree first.',{fair:1,harmony:1}],
  ['argues for whichever means more sleep.',{self:1.6}],
  ['asks to fly it.',{glory:1.4,curious:.6}],
  ['is plainly thrilled.',{curious:1.6,glory:.3}],
  ["says they'll back whatever you choose.",{approval:1.6,harmony:.4}]]),
E('letters','Mail window',"You could send one short burst of messages home, if you're willing to spend the power.",1,[
  ["Send everyone's letters",{s:-2,all:1},"Everyone's faces soften a little as they write.",['warm','share','spend']],
  ["Only {s}'s, it's urgent",{sub:1},'{s} thanks you quietly.',['favorS']],
  ['Skip it',{},"The window closes without anyone sending a thing.",['harsh']]],[
  ['checks what the power budget can stand.',{mission:1.5}],
  ['asks you to make sure {s}’s letter gets through.',{help:1.2},'s',null,[0,1]],
  ['counts out the characters per person.',{fair:1.6},null,null,[0]],
  ['writes the longest letter.',{self:1.3,glory:.6},null,null,[0]],
  ['reads theirs aloud.',{glory:1.6,harmony:.3},null,null,[0]],
  ['sends nothing, and watches who else does.',{hide:1.6,curious:.5},null,null,[0,1]],
  ['writes to a business contact, not to family.',{profit:1.5,mission:.3},null,null,[0]]]),
E('rats','Chewed wrappers',"Something has been chewing through the dry goods.",1,[
  ['Repack everything tonight',{all:-1},"It's tedious work, but it does the job.",['harsh']],
  ['Write off the damaged crate',{s:-4},"You write it off and shove the crate out of the airlock.",['spend']]],[
  ['seals the bulkhead first.',{mission:1.5}],
  ["offers to help {s} check their crates for damage.",{help:1.1},'s'],
  ['logs each ruined packet.',{fair:1.3,profit:.6}],
  ['checks whether the wrappers on their favourites are intact.',{self:1.6}],
  ['builds an elaborate trap.',{curious:1.1,glory:.9}],
  ['offers to repack the hold alone.',{hide:1.6,approval:.4}]]),
E('credit','A name for the record',"The company sends its thanks to “whoever fixed the pump”. It was mostly {s}.",1,[
  ['Name {s}',{},"{s}'s name goes in the record.",['creditS']],
  ['Name the whole crew',{},"You put everyone's name in the record.",['share']],
  ['Take the credit yourself',{},"The company sends its congratulations to you, and you don't correct them.",['selfish']]],[
  ['tells everyone they helped too.',{glory:1.7}],
  ['asks only whether you were pleased.',{approval:1.7}],
  ['says the name should be whoever did the work.',{fair:1.4,help:.4},'s'],
  ['is already back at work.',{mission:1.4,self:.4,hide:.3}],
  ['mentions that {s} only did half of it.',{hurt:1,glory:.6},'s'],
  ["asks whether there's a bonus in it.",{profit:1.5,self:.4}],
  ['thanks {s} for doing the work.',{help:.8,harmony:.8},'s']]),
E('medicine','One dose',"{s} and {o} are both ill, and there's only enough medicine for one of them.",2,[
  ['Medicine for {s}',{sub:2,obj:-1},"{s} recovers, but {o} gets worse.",['favorS','burdenO']],
  ['Medicine for {o}',{obj:2,sub:-1},"{o} recovers, but {s} gets worse.",['favorO','burdenS']],
  ['Split the dose',{sub:1,obj:1,s:-2},"You give each of them half a dose, which uses up the rest of the kit.",['share','spend']]],[
  ['argues {s} needs it more.',{help:1.2},'s'],
  ['argues {o} needs it more.',{help:1.2},'o'],
  ['suggests a coin toss.',{fair:1.5,harmony:.4}],
  ['asks how many hands the ship can spare.',{mission:1.5}],
  ["asks, quietly, whether there's any left for them.",{self:1.6}],
  ['keeps them both laughing.',{harmony:1.5,care:.4},null,'n'],
  ['asks what the medicine cost.',{profit:1.3,fair:.4}]]),
E('brawl','Fists in the galley','{s} and {o} came to blows over a ration tin.',2,[
  ['Punish {s}',{sub:-1},"{s} goes without a meal.",['burdenS','order']],
  ['Punish {o}',{obj:-1},"{o} goes without a meal.",['burdenO','order']],
  ['Punish both',{sub:-1,obj:-1},"Both of them go without a meal.",['share','order']],
  ['Let it go',{},"You let it go, and somebody quietly eats the tin they were fighting over.",['lenient']]],[
  ['swears {s} started it.',{hurt:1.1},'s'],
  ['swears {o} started it.',{hurt:1.1},'o'],
  ['says both get the same, whoever started it.',{fair:1.6}],
  ['says punishment wastes a pair of hands.',{mission:1.4,self:.3}],
  ['saw it all, and says nothing.',{hide:1.3,harmony:.7,self:.4},null,'n'],
  ['makes them shake hands.',{harmony:1.6},null,'n'],
  ['tells you exactly what happened, unasked.',{approval:1.5,fair:.5}],
  ['asks whether the ration tin is still up for grabs.',{self:1.6,profit:.3}]]),
E('anomaly','Something on the scanner',"Something on the scanner doesn't match anything in the catalogue, and going to look would cost you two days.",0,[
  ['Go and look',{s:-6,risk:[.5,9,"It's a derelict ship, and its hold is still stocked.","It turns out to be nothing but ice and rock."]},"You change course to take a look.",['detour','gamble','know']],
  ['Log it and move on',{},"You log the coordinates for someone else to check out.",['safe']]],[
  ["can't look away from the scanner.",{curious:1.8}],
  ['adds up what two days would cost.',{mission:1.2,self:.5,profit:.5}],
  ["asks whether anyone else knows it's there.",{profit:1.2,curious:.4,hide:.4}],
  ['is already planning what to call it.',{glory:1.5,curious:.5}],
  ['waits to hear what you think.',{approval:1.5}],
  ["asks who's strong enough for a detour.",{care:1.4,mission:.3}],
  ['thinks some things are better left alone.',{hide:1.3,self:.6}]]),
E('notebook','A lost notebook',"A notebook has turned up in the galley, with no name on it.",0,[
  ['Read it aloud to find the owner',{},"It's full of private thoughts, and nobody claims it.",['privacy']],
  ['Leave it on the table',{},"By morning the notebook has disappeared.",['decent']]],[
  ['has read two pages before anyone stops them.',{curious:1.6,glory:.3}],
  ['slips it into a pocket.',{hide:1.6,profit:.4,curious:.4}],
  ['says nobody touches it till the owner speaks up.',{fair:1.1,harmony:.9}],
  ['points out the notebook to you.',{approval:1.6,mission:.3}],
  ['shakes it to see if anything falls out.',{profit:1.3,curious:.6}],
  ['loses interest in the notebook and gets back to work.',{mission:1.3,self:.4}],
  ['reads a line aloud, for the laugh.',{glory:1.3,harmony:.4},null,null,[0]]]),
E('portion','One portion over',"The count came out one portion over, so somebody gets an extra meal.",1,[
  ['Give it to {s}',{sub:1},"{s} eats it gratefully.",['favorS']],
  ['Back into stores',{s:1},"It goes back on the shelf for later.",['safe','share']]],[
  ['says {s} should have it.',{help:1.2},'s'],
  ['says nobody, unless everyone gets one.',{fair:1.7}],
  ['explains at length why it should be theirs.',{self:1.4,glory:.5}],
  ['says it goes back on the shelf.',{mission:1.4,fair:.4}],
  ['offers to trade a cigarette for it.',{profit:1.4,self:.5}],
  ['points out {s} had seconds yesterday.',{hurt:1,fair:.6},'s']]),
E('relay','The burned relay',"A relay has burned out, and the log says {s} was the last person to touch it.",1,[
  ["Dock {s}'s ration",{sub:-1,s:1},"{s} accepts it without a word.",['burdenS','order']],
  ['Fix it, no blame',{s:-2},"The relay gets replaced and nobody is blamed.",['warm','spend']]],[
  ["backs up {s}'s story without being asked.",{help:1.2},'s'],
  ['says they saw {s} near it, too.',{hurt:1.1},'s'],
  ['wants to see the log before anyone gets blamed.',{fair:1.3,curious:.6}],
  ['is already swapping in a spare.',{mission:1.5}],
  ['tells everyone to let it go.',{harmony:1.4,hide:.5}],
  ['spends a long time with the log file afterwards.',{hide:1.4,curious:.6}],
  ['asks what a relay costs at port.',{profit:1.4}]]),
E('drill','Lifeboat drill',"The lifeboat has room for every person, but not for every bag.",1,[
  ['Bags stay behind',{},"There's a lot of grumbling, but the drill goes quickly.",['order','share']],
  ['Everyone keeps one bag',{s:-2},"It's slower, and something still has to be left behind to make room.",['spend','warm']]],[
  ['is first in line at the lifeboat hatch.',{self:1.7}],
  ['offers to keep an eye on {s} during the drill.',{help:1.1},'s'],
  ['insists on being last into the boat.',{glory:1.3,mission:.6,care:.3}],
  ['argues about the bag rule longer than anyone.',{hide:1.4,profit:.7,self:.4}],
  ['times the drill and asks to run it again.',{mission:1.6,approval:.3}],
  ['checks everyone has the same room.',{fair:1.5}],
  ['jokes the whole way through.',{harmony:1.5}],
  ["asks how the lifeboat's engine works.",{curious:1.6}]]),
E('vote','Which way?',"The crew wants a say in the route. The fast way is rough on everyone, and the slow way will cost you food.",1,[
  ['Fast and rough',{all:-1},"You decide on the fast route.",['order','harsh']],
  ['Slow and hungry',{s:-4},"You decide on the slow route.",['order','spend']],
  ['Put it to a vote',{vote:1},"The crew votes.",['share','lenient']]],[
  ['votes for whatever gets there first.',{mission:1.5,self:.2},null,null,[2]],
  ['votes for whatever means less work.',{self:1.6},null,null,[2]],
  ['says your vote should count the same as theirs.',{fair:1.6},null,null,[2]],
  ['votes the way {s} votes.',{help:1},'s',null,[2]],
  ["asks what you'd prefer before voting.",{approval:1.6},null,null,[2]],
  ['goes round collecting votes.',{glory:1.2,harmony:.7},null,null,[2]],
  ['votes for the route with more to see.',{curious:1.6},null,null,[2]]]),
E('crate','Not on the manifest',"Behind a panel you find a crate that isn't on the manifest.",0,[
  ['Open it',{risk:[.6,6,"It's full of tinned food, and plenty of it.","It's only machine parts, which are worthless out here."]},'You prise it open.',['search','know']],
  ['Report it',{},'You send a note to the company and leave it sealed.',['honest']],
  ['Leave it sealed',{},"You put the panel back and say nothing.",['decent']]],[
  ['goes very pale.',{hide:1.7}],
  ['wants it open now.',{curious:1.5,profit:.5}],
  ["asks who'd buy whatever's in it.",{profit:1.5}],
  ["says it's not on the manifest, so not our problem.",{mission:1.2,hide:.6,self:.3}],
  ['says whatever is inside gets split.',{fair:1.5}],
  ['offers to be the one who opens it.',{glory:1.3,curious:.5},null,null,[0]],
  ['looks to you before saying anything.',{approval:1.4,hide:.3}]]),
E('hand','Crushed hand','{s} caught a hand in the cargo lift.',1,[
  ['Full rest for {s}',{sub:1,s:-2},"{s} gets some proper rest.",['favorS']],
  ['Keep working, we need hands',{sub:-1,s:2},"{s} carries on working one-handed.",['burdenS','harsh']]],[
  ["takes over {s}'s jobs without being asked.",{help:1.3},'s'],
  ['says {s} should have watched the gap.',{hurt:1,fair:.3},'s'],
  ["fixes the lift so it can't happen again.",{mission:1.2,curious:.7}],
  ['stays well clear of the lift all week.',{self:1.6}],
  ["asks whether anyone's owed compensation.",{profit:1.2,fair:.6}],
  ["wants {s}'s jobs shared out evenly.",{fair:1.6}],
  ['fusses over {s} where everyone can see.',{help:.6,glory:1.1},'s']]),
E('word','A quiet word','You have a moment alone with {s}.',1,[
  ['Praise their work',{},"{s} takes it in without saying much.",['praiseS']],
  ['Ask what they really want',{ask:1},"You ask, and wait to see what they say.",[]],
  ['Tell them to pull their weight',{},"{s} hears you out in silence.",['warnS']]],[
  ['pretends not to listen.',{hide:1,curious:.8},null,'n'],
  ['asks {s} afterwards what you talked about.',{curious:1.1,fair:.5},'s'],
  ['assumes {s} got special treatment.',{fair:1.1,hurt:.6},'s'],
  ['hovers nearby, hoping for a word too.',{approval:1.5,glory:.4},null,'n'],
  ['gets on with the work.',{mission:1.3,self:.3},null,'n'],
  ['finds a reason to be in the room.',{glory:1,approval:.6,curious:.4},null,'n']]),
E('sensor','A job outside',"A sensor outside the hull needs resetting. It's an hour in a suit, and there's real risk involved.",0,[
  ['Ask for a volunteer',{vol:1},'',['lenient']],
  ['Leave it broken',{s:-3},"You fly half-blind and burn extra fuel because of it.",['safe','spend']]],[
  ['checks the tether lines twice.',{mission:1.4,care:.4},null,null,[0]],
  ['is very busy with their boots.',{self:1.6}],
  ["asks whether the sensor is worth anyone's neck.",{care:1.2,self:.5,harmony:.3}],
  ['asks to watch from the airlock.',{curious:1.6},null,null,[0]],
  ["says whoever hasn't been out yet should go.",{fair:1.5}],
  ['catches your eye, hoping to be picked.',{approval:1.5,glory:.4},null,'v',[0]],
  ['steps forward first, loudly.',{glory:1.6},null,'v',[0]],
  ['quietly starts suiting up.',{mission:1,care:.7,hide:.4},null,'v',[0]]]),
E('request','A private request',"{s} asks you, quietly, for an extra ration. They won't say why.",1,[
  ['Give it',{favor:1},'You slip {s} a ration.',['grantS']],
  ['Refuse',{},"{s} nods and leaves without arguing.",['refuseS']]],[]),
E('accuse','An accusation','{s} says {o} has been stealing food.',2,[
  ["Search {o}'s bunk",{accuse:'search'},"You go through {o}'s bunk.",['search','burdenO']],
  ['Ask {o} directly',{accuse:'ask'},'You ask {o}.',['honest']],
  ['Dismiss it',{accuse:'dismiss'},'You tell them both to drop it.',['lenient','refuseS']]],[
  ['says {o} would never.',{help:1.1},'o','n'],
  ["says they've wondered about {o} too.",{hurt:1.1},'o'],
  ['says nobody gets searched unless everyone does.',{fair:1.4,hide:.7}],
  ['goes still at the word “search”.',{hide:1.6},null,null,[0]],
  ["says it's not worth splitting the crew over.",{harmony:1.5,hide:.4}],
  ["says whatever's missing should come out of {o}'s share.",{mission:.9,fair:.6,hurt:.5},'o'],
  ["asks what you're going to do about it.",{approval:1.3,glory:.3}]]),
E('cards','A card game',"A card game has started up in the galley, and the stakes are tomorrow's rations.",0,[
  ['Allow it',{wager:1},"Rations change hands well into the night.",['lenient']],
  ['Ban gambling',{},"The cards go back in the drawer, and a few people grumble.",['order']]],[
  ['wins hand after hand.',{profit:1.6,curious:.3},null,'w',[0]],
  ['deals, and keeps score to the crumb.',{fair:1.5,mission:.3},null,null,[0]],
  ['sits out to save their strength.',{self:1.5,mission:.3},null,'o',[0]],
  ['plays mostly to keep everyone laughing.',{harmony:1.5},null,null,[0]],
  ["plays mostly to watch everyone's faces.",{curious:1.2,hide:.5},null,null,[0]],
  ['makes a show of every winning hand.',{glory:1.6},null,null,[0]],
  ['asks you whether this is allowed.',{approval:1.4}]]),
E('cabin','A cold cabin',"The reactor needs a rest, so one cabin has to go cold for the week.",1,[
  ["{s}'s cabin",{sub:-1},"{s} spends the week sleeping in a coat.",['burdenS']],
  ['Yours',{s:-1},"You spend the week sleeping in a coat and eating a little more to stay warm.",['captainGives']],
  ['Draw lots',{lots:1},'',['share']]],[
  ['offers to swap with {s}.',{help:1.2},'s'],
  ["says rank shouldn't decide it.",{fair:1.5}],
  ["checks their own cabin isn't on the list.",{self:1.6,hide:.3}],
  ['offers their own cabin, loudly.',{glory:1.4,approval:.3}],
  ['works out which cabin saves the most power.',{mission:1.2,curious:.6}],
  ["says they'll go along with whatever you decide.",{approval:1.4,harmony:.5}]])
];

// Events that make you pick a person: somebody to do a job, or to win or lose something.
// The question is shown above the crew list. If the response you choose names nobody, nobody is picked.
const ASK = {salvage:'Who goes out?', shift:'Who takes the night watch?', frost:'Who goes out to chip the ice?',
  bunk:'Who gets the warm bunk?', portion:'Who gets the extra portion?', suit:'Who keeps the good suit?',
  cabin:'Whose cabin goes cold?', letters:'Whose letter is urgent?', trade:'Who is the medicine for?'};
// Trades: somebody adept at it does the job better.
const ROLE = {salvage:'pilot', shift:'engineer', frost:'deckhand'};
EVENTS.forEach(e => { if (ASK[e.id]) e.ask = ASK[e.id]; if (ROLE[e.id]) e.role = ROLE[e.id]; });

// The pool of jobs. Any of them can come up, whether or not anybody aboard is trained for it,
// so sometimes there is no right person and you still have to pick one.
const JOB_R = [
  ['says it is better done sooner than later.',{mission:1.4}],
  ['asks to be left out of it, politely.',{self:1.6}],
  ['volunteers where you can hear it.',{glory:1,approval:1.1}],
  ["asks whether it is anyone else's turn.",{fair:1.6}],
  ['wants to know how it works before anybody starts.',{curious:1.6}],
  ['offers to give {s} a hand with it.',{help:1.2},'s'],
  ['lingers by the hatch to see who gets picked.',{approval:1.4,glory:.4}],
  ['wonders aloud what the others are doing instead.',{hide:1.5,self:.4}]
];
DUTIES.forEach(d => EVENTS.push({
  id:'job_' + d.id, title:'A job needs doing', text:d.desc, subj:1, job:d, ask:'Who does it?',
  ch:[['Send {s}',{job:1},'{s} gets on with it.',[]], ['Leave it',{job:0},'It stays undone.',[]]],
  r:JOB_R
}));

// Events the crew brings about. Bad blood needs two people who can't stand each other, and something gone
// missing makes people look at whoever they already distrust.
EVENTS.push(
E('feud','Bad blood',"{s} and {o} have been at each other for days, and the rest of the crew is starting to take sides.",2,[
  ['Put them on the same shift until they sort it out',{pair:'together'},"You put them on the same shift and tell them to sort it out.",['order','gamble']],
  ['Keep them on opposite watches',{pair:'apart',s:-1},"You redraw the watch bill so they hardly see each other. It costs a little, but the shouting stops.",['spend','lenient']],
  ['Side with {s}',{pair:'s'},"You make it plain that you think {s} is in the right.",['favorS','burdenO']]],[
  ["takes {s}'s side.",{help:1.1},'s'],
  ["takes {o}'s side.",{help:1.1},'o'],
  ['says they should both be docked a ration.',{fair:1.4,mission:.4},null,'n'],
  ['keeps well out of it.',{self:1.4,hide:.5},null,'n'],
  ['tries to get them to talk it through.',{harmony:1.6,care:.3},null,'n'],
  ["says it's slowing the work down.",{mission:1.5},null,'n'],
  ['stirs it up whenever {x} walks past.',{hurt:1,glory:.3},'x']]),
E('kit',"Something's gone missing","{s}'s good knife has gone from their bunk, and {s} wants it found.",1,[
  ['Search every bunk',{},"You turn the bunks over. The knife turns up wedged behind {s}'s own mattress, and nobody apologises for the looks they gave each other.",['search','harsh']],
  ['Tell {s} to mind their own things',{},"{s} goes off muttering.",['refuseS']],
  ['Give {s} the spare from the tool locker',{s:-1},"{s} takes it, though plainly they'd rather know who had theirs.",['favorS']]],[
  ['looks hard at {x}.',{hurt:1,fair:.3},'x'],
  ['says {x} would never.',{help:1,harmony:.3},'x'],
  ["asks what a knife like that is worth.",{profit:1.4},null,'n'],
  ['offers to help {s} look.',{help:1,care:.3},'s'],
  ["says nobody's searching their bunk.",{hide:1.6,self:.4},null,'n'],
  ['says it will turn up, and gets back to work.',{mission:1.4,harmony:.3}],
  ['wants to know exactly when it was last seen.',{curious:1.4,fair:.4}]])
);
// Keep the original order for saves that reconstruct their voyage using the old shuffle.
const LEGACY_EVENT_COUNT = EVENTS.length;

// Each weight is relative to an ordinary event (1). The choice reactions below use
// the same gates as the original events, with the choice index first for readability.
const on = (choice,t,f,to=null,flag=null) => [t,f,to,flag,[choice]];
const weighted = (weight,...event) => ({...E(...event),weight});
EVENTS.push(
// Ordinary days
weighted(1.25,'clock','Two ship times','The galley clock and the bridge clock disagree. Neither crew shift wants to be the one that changes.',0,[
  ['Set both to bridge time',{},"You reset the galley clock and keep the current watch bill.",['order']],
  ['Change over at the next watch',{},"You pick a changeover time and post it by both clocks.",['share']]],[
  on(0,'checks the galley clock against the bridge twice.',{mission:1.6}),
  on(0,'points out which shift has just lost ten minutes of breakfast.',{fair:1.6}),
  on(1,'adds a note for anyone who sleeps through the changeover.',{care:1.4,approval:.5}),
  on(1,'suggests calling the extra ten minutes a holiday.',{harmony:1.6})]),
weighted(1.15,'window','A clear window','For once the observation glass is clear enough to see the dust lanes against the stars.',0,[
  ['Turn down the galley lights',{},"You dim the lights for one watch. The dust lanes come into view.",['know']],
  ['Keep the lights up',{},"The galley stays bright enough to finish the inventory.",['safe']]],[
  on(0,'traces a dust lane on the glass with a fingertip.',{curious:1.7}),
  on(0,'makes sure the shortest people get to stand at the front.',{fair:1.3,care:.7}),
  on(1,'uses the good light to check the dates on the bottom shelf.',{mission:1.7}),
  on(1,'draws the dust lanes from memory on the back of the tally sheet.',{harmony:1.3,curious:.9})]),
weighted(1.2,'labels','Faded labels','The same three drawers keep swallowing the same three tools. The labels have rubbed off.',0,[
  ['Label them by tool',{},"You mark the drawers with the names from the inventory.",['order']],
  ['Label them by job',{},"You sort the drawers into kits for the jobs the crew does most often.",['share']]],[
  on(0,'copies the spelling from the manual, right down to the hyphen.',{mission:1.6}),
  on(0,'writes the labels large enough to read from across the bay.',{care:1.3,approval:.7}),
  on(1,'checks that the two most-used kits each have a wrench.',{fair:1.6}),
  on(1,'tries to get a kit named after themselves.',{glory:1.7})]),
weighted(1.05,'song','Same tune, different words','Two watches know the same old work song with different words. The galley has heard both versions all week.',0,[
  ['Put both versions in the shipbook',{},"You give each watch a page in the shipbook.",['share']],
  ['Leave the words to each watch',{},"You leave the book as it is and let each watch sing its own version.",['lenient']]],[
  on(0,'checks that neither version gets the smaller page.',{fair:1.6}),
  on(0,'signs the bottom of their version in oversized letters.',{glory:1.6}),
  on(1,'tries a verse from the other watch to see how it fits.',{curious:1.6}),
  on(1,'makes up a chorus both watches can sing.',{harmony:1.6})]),
weighted(.95,'bench','The spare bench','A clear corner of the hold has room for one bench. Both the repair crew and the off-watch crew want it.',0,[
  ['Make it a repair station',{},"You bolt the bench down and set a tool tray beside it.",['order']],
  ['Make it a seat for the off-watch',{},"You move it against the wall so someone can sit without blocking the aisle.",['warm']]],[
  on(0,'tests whether the bench stays put under a stubborn bolt.',{mission:1.6}),
  on(0,'marks a spot for the tools everybody borrows.',{fair:1.5,mission:.4}),
  on(1,'claims the end farthest from the draught.',{self:1.7}),
  on(1,'fetches a folded blanket for the hard seat.',{harmony:1.3,care:.7})]),
weighted(.9,'snapshot','For the noticeboard','A working camera turns up in a drawer. The noticeboard has room for one print.',0,[
  ['Take a crew photograph',{},"You take a group photograph by the galley hatch and pin it up.",['warm']],
  ['Photograph the ship’s wake',{},"You take a picture through the stern glass and pin it up.",['know']],
  ['Leave the space blank',{},"You put the camera away. The pin stays where it was.",['quiet']]],[
  on(0,'makes sure nobody is hidden in the back row.',{fair:1.6}),
  on(0,'stands where the light catches their good side.',{glory:1.7}),
  on(1,'asks why the wake spreads wider on one side.',{curious:1.7}),
  on(1,'adds the date and heading to the photograph.',{mission:1.5,approval:.4}),
  on(2,'looks relieved to be spared a pose.',{self:1.4,hide:.8}),
  on(2,'straightens the old notices around the empty space.',{approval:1.5,mission:.4})]),

// Welcome breaks
weighted(.85,'sprouts','First crop','A forgotten tray in the grow bay has come in thick with pea shoots.',0,[
  ['Serve them fresh',{all:1},"The galley dishes out a bowl of greens with supper.",['warm','share']],
  ['Dry them for later',{s:3},"The galley dries the shoots and adds three bundles to stores.",['safe']]],[
  on(0,'measures out a bowl for the late watch before taking any.',{fair:1.6,care:.5}),
  on(0,'takes the fullest bowl while the ladle is still in the pot.',{self:1.7}),
  on(1,'labels the bundles with their drying date.',{mission:1.6}),
  on(1,'asks how much of the original weight is left.',{curious:1.4,profit:.7})]),
weighted(.75,'voucher','A credit from port','A station admits it billed you twice for docking. You can take the difference in food or supplies for the bunks.',0,[
  ['Take food for the hold',{s:5},"The station sends over a crate of dry staples.",['safe','trade']],
  ['Take new bedding',{all:1},"Clean blankets go to every bunk.",['warm','share']]],[
  on(0,'weighs the crate against the amount on the credit slip.',{fair:1.5,profit:.7}),
  on(0,'makes space for the crate on the driest shelf.',{mission:1.5}),
  on(1,'checks that the night watch got the same blankets.',{fair:1.6}),
  on(1,'picks through the stack for the softest one.',{self:1.7})]),
weighted(.9,'quietdrive','Running smooth','The drive is running so smoothly that the next scheduled maintenance check can wait a watch.',0,[
  ['Give the crew the watch off',{all:1},"The crew gets a full watch to rest before the next check.",['warm']],
  ['Check it early anyway',{s:2},"The early inspection catches a slow coolant leak before any more is lost.",['safe']]],[
  on(0,'finds the quietest bunk before anyone else.',{self:1.6}),
  on(0,'leaves a note asking the early risers to keep the galley door shut.',{care:1.3,harmony:.7}),
  on(1,'marks the coolant level so the next watch can verify it.',{mission:1.7}),
  on(1,'asks to see the worn gasket under a lens.',{curious:1.7})]),
weighted(.6,'gardengift','A gift in transit','A freighter has fresh fruit to spare and offers a basket as you pass alongside.',0,[
  ['Accept it for the galley',{all:1},"The fruit goes straight into bowls for the next meal.",['warm','share']],
  ['Send a spare filter in return',{s:-1,all:1},"You send a filter across, and the crew shares the fruit at supper.",['trade','honest']],
  ['Decline and keep moving',{},"You thank the freighter. The basket stays aboard their ship.",['safe']]],[
  on(0,'claims the bruised fruit so someone else gets a good piece.',{care:1.5,fair:.6}),
  on(0,'leans over the bowls to find the ripest one.',{self:1.6}),
  on(1,'checks the filter’s part number before packing it.',{mission:1.5,approval:.5}),
  on(1,'asks the freighter to tell the exchange as a two-way favour.',{glory:1.5,profit:.5}),
  on(2,'waves until the freighter is out of sight.',{harmony:1.6}),
  on(2,'notes the fruit on the list of things to buy at port.',{profit:1.4,mission:.5})]),
weighted(.75,'relaythanks','Thanks from the relay','A relay station has been using the public charts your ship helped correct. Its operator offers you a small allotment of supplies or a public acknowledgment.',0,[
  ['Take the supplies',{s:4},"A supply drone leaves a parcel at the lock.",['trade']],
  ['Put the whole crew on the acknowledgment',{},"The operator broadcasts the thanks with the crew roster attached.",['share','warm']]],[
  on(0,'checks every seal before signing for the parcel.',{mission:1.5,hide:.5}),
  on(0,'asks how much the drone delivery would have cost.',{profit:1.6}),
  on(1,'checks every name against the current roster.',{fair:1.6}),
  on(1,'records the broadcast to play it for the late watch.',{harmony:1.5,glory:.6})]),
weighted(.7,'freshwater','Water to spare','The condenser produces a rare surplus of clean water. There is only room to keep it if you empty the utility tank first.',0,[
  ['Run hot showers',{all:1},"Everybody gets time under hot water before the tank runs dry.",['warm','share']],
  ['Fill the utility tank',{s:3},"You save the clean water for work that would otherwise use bottled stores.",['safe']]],[
  on(0,'times their shower so the last person gets hot water too.',{fair:1.6,care:.5}),
  on(0,'claims the first shower before the queue forms.',{self:1.7}),
  on(1,'marks the new water level on the side of the tank.',{mission:1.6}),
  on(1,'asks how much bottled water the refill will save.',{profit:1.5,curious:.6})]),

// Bad days
weighted(.9,'freezer','A warming freezer','The freezer door won’t seal. The thermometer has been edging up since breakfast.',0,[
  ['Fit the spare gasket',{s:-3},"The new gasket holds and the freezer cools back down.",['spend','safe']],
  ['Move the food into the cold locker',{all:-1},"The crew hauls everything across before it thaws.",['harsh','share']],
  ['Write off the freezer stock',{s:-5},"You discard the thawed stock and mark the freezer out of service.",['safe']]],[
  on(0,'runs a slip of paper around the new gasket to check the seal.',{mission:1.7}),
  on(0,'asks what the old gasket was made of.',{curious:1.6}),
  on(1,'keeps the crates moving in order of what thaws first.',{mission:1.6}),
  on(1,'takes the empty crate back rather than another full one.',{self:1.7}),
  on(2,'records the discarded stock down to the last packet.',{fair:1.5,profit:.6}),
  on(2,'asks if the broken freezer can be sold for parts.',{profit:1.6})]),
weighted(.8,'blackout','Lights out in the passage','The passage lights have gone dark. A portable lamp or a long detour would keep the passage safe until the next scheduled repair.',0,[
  ['Set out the portable lamp',{s:-2},"You use the spare lamp and its last battery. The passage opens again.",['spend','safe']],
  ['Close the passage',{all:-1},"Everyone spends the watch carrying things the long way round.",['harsh']]],[
  on(0,'aims the lamp at the step everyone trips on.',{care:1.5,mission:.5}),
  on(0,'checks how much run time is printed on the battery.',{curious:1.5,profit:.5}),
  on(1,'posts a detour arrow at both ends.',{mission:1.6,approval:.4}),
  on(1,'keeps count of who has made the most trips.',{fair:1.6})]),
weighted(.7,'latch','A cargo latch gives way','A cargo rack shifts during a turn and knocks {s} to the deck. The rack is wedged in place, but {s} is still sore.',1,[
  ['Give {s} the rest of the watch off',{sub:1,s:-1},"{s} lies down while you use the emergency work kit to cover the shift.",['favorS','spend']],
  ['Keep {s} on light duty',{sub:-1},"{s} stays on watch and takes the lighter jobs.",['burdenS']],
  ['Stop work and brace the rack',{all:-1},"The crew spends the rest of the watch fitting a brace.",['harsh','safe']]],[
  on(0,'brings {s} a blanket before going back on watch.',{help:1.2,care:.5},'s'),
  on(0,'asks whether every injury gets the same rest allowance.',{fair:1.6}),
  on(1,'moves the lighter crates within reach of {s}.',{help:1.2,mission:.5},'s'),
  on(1,'checks the new job list for a chance to take the lightest task.',{self:1.7}),
  on(2,'tests the brace as soon as it is fitted.',{mission:1.6}),
  on(2,'asks {x} to hold the brace while they fetch a clamp.',{help:.8,approval:1.1},'x')]),
weighted(.8,'filterdust','Dust in the filters','Fine dust is backing up past the last intake filter and settling on the mess tables.',0,[
  ['Use the spare filter',{s:-3},"The replacement clears the air, at the cost of your last spare.",['spend','safe']],
  ['Wash the old filter by hand',{all:-1},"The crew flushes the dust out by hand. The old filter clears.",['harsh','share']]],[
  on(0,'dates the new filter before sliding it into place.',{mission:1.6}),
  on(0,'marks the missing spare on the next port order.',{profit:1.4,approval:.5}),
  on(1,'makes a tally so nobody gets stuck with the whole wash.',{fair:1.6}),
  on(1,'turns the rinsing into a call-and-response song.',{harmony:1.7})]),
weighted(.5,'crackedtank','A cracked reserve tank','A crack opens in the reserve tank. You can drain it into spare drums or abandon the reserve before it leaks into the hold.',0,[
  ['Drain it into drums',{s:-1,all:-1},"The crew saves most of the reserve, but loses a watch to the transfer.",['harsh','safe']],
  ['Dump the reserve overboard',{s:-5},"You vent the reserve before it reaches the cargo.",['spend','safe']]],[
  on(0,'labels each drum as it fills.',{mission:1.6}),
  on(0,'steers clear of the heaviest drum.',{self:1.6}),
  on(1,'asks to see the gauge fall before anyone opens the hold.',{mission:1.5,curious:.6}),
  on(1,'works out what a replacement fill will cost at port.',{profit:1.6})]),
weighted(.55,'galleyvent','Smoke in the galley','The galley vent has stalled and a haze hangs over the stove. The cold meals will stretch less far.',0,[
  ['Shut the stove and serve cold meals',{s:-2},"You close the stove for the watch and use extra cold rations.",['safe','spend']],
  ['Replace the vent motor now',{s:-4},"The spare motor clears the haze in time for a hot meal.",['spend','warm']]],[
  on(0,'checks that the late watch has the same cold portions.',{fair:1.6}),
  on(0,'leaves the smokiest seat and claims a spot by the hatch.',{self:1.7}),
  on(1,'listens for a change in pitch as the new motor starts.',{curious:1.6,mission:.5}),
  on(1,'sets out bowls once the galley is clear.',{harmony:1.5,approval:.5})])
);

// Keep this boundary so the first weighted pool can still replay its saved voyages.
const FIRST_WEIGHTED_EVENT_COUNT = EVENTS.length;

EVENTS.push(
weighted(1.2,'bootrack','Boots in the passage','Off-watch boots keep piling up beside the hatch, right where the next watch has to step.',0,[
  ['Give each pair a hook',{},"You put a row of hooks beside the hatch, one for each pair.",['share']],
  ['Move all boots back to the bunks',{},"You clear the hatch and ask everyone to keep their boots in their own cabin.",['order']]],[
  on(0,'moves the hooks closer together so there is room for everyone.',{fair:1.6}),
  on(0,'picks the hook closest to the hatch.',{self:1.7}),
  on(1,'marks the cleared strip so it stays clear.',{mission:1.6}),
  on(1,'carries a spare pair back for {x}.',{help:1.1,care:.5},'x')]),
weighted(1.05,'galleyseats','A place at the table','Two watches keep arriving for supper at once. There are enough seats if everyone squeezes in.',0,[
  ['Keep one supper and squeeze in',{},"You push the benches together and set one table.",['warm']],
  ['Stagger the supper bells',{},"You post separate meal times for the two watches.",['order','share']]],[
  on(0,'moves down the bench to make room for {x}.',{help:1.1,harmony:.5},'x'),
  on(0,'takes the end seat with room to stretch.',{self:1.7}),
  on(1,'checks the new times against both watch lists.',{mission:1.6}),
  on(1,'asks whether the late sitting gets first pick tomorrow.',{fair:1.6})]),
weighted(1.05,'spool','Voices on a spool','An old recorder turns up in the relay locker. It contains a former crew’s messages about ordinary ship life.',0,[
  ['Play a few of the routine entries',{},"You play a short entry about a kettle that took two hours to boil.",['know']],
  ['Catalogue the spool and put it away',{},"You note the date and put the spool in the archive.",['decent']]],[
  on(0,'leans closer whenever the old crew mentions a part of the ship.',{curious:1.7}),
  on(0,'does an impression of the crewmate complaining about the kettle.',{harmony:1.6,glory:.5}),
  on(1,'looks up which vessel number belongs on the sleeve.',{mission:1.5,curious:.5}),
  on(1,'files the spool where nobody will trip over it again.',{hide:1.6,approval:.4})]),
weighted(1.05,'cardtable','A wobbly table','The galley table tips every time somebody rests an elbow on it.',0,[
  ['Shim the short leg',{},"You wedge a scrap under the short leg and leave the table in place.",['safe']],
  ['Move the table across the galley',{},"The table sits flat on the other side of the galley, where it catches the vent breeze.",['know']]],[
  on(0,'checks the shim with a mug filled right to the brim.',{mission:1.6,curious:.5}),
  on(0,'pulls up a chair at their usual corner.',{self:1.6}),
  on(1,'checks that the new aisle is wide enough for two people.',{mission:1.5,care:.5}),
  on(1,'offers {x} the chair farthest from the vent.',{help:1.2,care:.5},'x')]),
weighted(.95,'notices','Room on the board','The noticeboard is full. Half the notices are out of date and the other half are written on top of one another.',0,[
  ['Keep it for ship business',{},"You clear a column for the watch bill and the rest for ship notices.",['order']],
  ['Make a space for personal notes',{},"The watch bill stays, and everybody gets a strip for their own notes.",['share','warm']]],[
  on(0,'puts the latest watch bill where nobody can miss it.',{mission:1.6}),
  on(0,'takes down the expired notices without comment.',{approval:1.6}),
  on(1,'checks that all the strips are the same width.',{fair:1.6}),
  on(1,'pins up a sketch with their signature twice as large as the drawing.',{glory:1.7})]),

weighted(.75,'emergencydrill','Ahead of the bell','The crew finishes a scheduled drill with time to spare and every item accounted for.',0,[
  ['Call the rest of the watch free',{all:1},"You send the crew off to rest early.",['warm']],
  ['Use the time for one more practice run',{},"The second run goes faster and the crew leaves the equipment ready for use.",['order','safe']]],[
  on(0,'checks whether {x} wants the quiet corner of the galley.',{help:1.2,care:.4},'x'),
  on(0,'gets to their bunk while the corridor is still quiet.',{self:1.7}),
  on(1,'times the second run down to the last latch.',{mission:1.7}),
  on(1,'asks whether the faster time goes beside their name in the log.',{glory:1.6})]),
weighted(.65,'galleybonus','An extra crate','The supply locker holds a sealed crate of dry staples left over from the last inventory. The date stamp is still good.',0,[
  ['Put it into general stores',{s:4},"You add the crate to the counted shelves.",['safe']],
  ['Use it for a better supper',{all:1},"The galley cooks a fuller meal than anyone expected.",['warm','share']]],[
  on(0,'checks the date stamp before entering the crate in the ledger.',{mission:1.6}),
  on(0,'weighs the crate to see what the extra stock is worth.',{profit:1.6}),
  on(1,'packs a full plate for the crewmate still on watch.',{care:1.5,fair:.5}),
  on(1,'volunteers to scrape the serving pot clean.',{self:1.6,harmony:.4})]),
weighted(.7,'current','A pull in the right direction','A nearby moon is in just the right place to give the ship a free push along its course.',0,[
  ['Coast past the moon',{s:3},"You idle the drive while the moon swings the ship onto its next heading.",['safe']],
  ['Keep the powered course and survey the moon',{},"You hold your heading and take a full set of surface readings for the next ship through.",['know','honest']]],[
  on(0,'watches the power meter drop and writes down the saving.',{mission:1.2,profit:1.2}),
  on(0,'claims the first chance to nap while the drive is quiet.',{self:1.7}),
  on(1,'adds the observed craters to the chart point by point.',{mission:1.6,curious:.5}),
  on(1,'asks whether the next ship will see who made the map.',{glory:1.6})]),
weighted(.7,'warmlight','A lamp for the mess','A pair of warm bulbs turns up in a crate of old lighting parts. The bunks and the mess could both use them.',0,[
  ['Put them over the mess table',{all:1},"A warm light reaches the whole table for the first time in weeks.",['warm','share']],
  ['Keep them as spares',{s:2},"You store the bulbs in their padding and cross replacements off the order.",['safe']]],[
  on(0,'stays at the table after finishing their meal.',{harmony:1.6}),
  on(0,'adjusts the chair where the light falls best.',{self:1.7}),
  on(1,'checks the fittings listed on the cardboard sleeve.',{mission:1.6}),
  on(1,'marks the value of the two spares on the order sheet.',{profit:1.6})]),
weighted(.6,'returntool','The borrowed wrench','A cargo pilot finds your missing socket wrench in their toolbox and sends it back with a spare set of sockets.',0,[
  ['Put the whole set to work',{s:3},"The wrench and its spare sockets go into the working kit.",['safe','share']],
  ['Keep the socket set sealed for trade',{s:2},"You keep the wrench and mark the sealed sockets for the next port market.",['trade']]],[
  on(0,'tries each socket on a matching bolt before putting it away.',{curious:1.5,mission:.6}),
  on(0,'labels the kit so either watch can find it.',{fair:1.4,approval:.5}),
  on(1,'checks the market list for comparable sets.',{profit:1.7}),
  on(1,'asks for the sockets to be counted in front of both watches.',{fair:1.6})]),

weighted(.85,'driptray','A drip over the bunks','A cold pipe is dripping into the bunk room. The insulation is wet all the way to the next joint.',0,[
  ['Replace the wet insulation',{s:-2},"You fit new insulation and dry out the bunk room.",['spend','safe']],
  ['Move the bunks for the watch',{all:-1},"You put the bunks in the open mess and leave the pipe to dry.",['harsh']]],[
  on(0,'runs a finger under the new joint to check for water.',{mission:1.6}),
  on(0,'asks {x} whether their blankets are dry yet.',{help:1.1,care:.5},'x'),
  on(1,'takes the cot at the quiet end of the mess.',{self:1.7}),
  on(1,'checks whether the late watch has a clear path to its cots.',{fair:1.4,care:.5})]),
weighted(.8,'shiftingload','A load comes loose','The straps on a stack of crates have stretched. Each turn pushes the stack a little farther into the aisle.',0,[
  ['Fit the spare straps',{s:-3},"The new straps pull the load back tight against the wall.",['spend','safe']],
  ['Restack the load lower down',{all:-1},"The crew shifts the crates into shorter stacks by hand.",['harsh','share']]],[
  on(0,'puts a chalk mark on each strap so a slip will show.',{mission:1.6}),
  on(0,'checks the stretch rating printed on the new straps.',{curious:1.6}),
  on(1,'checks that everyone takes a turn at the heaviest stack.',{fair:1.6}),
  on(1,'offers to move the crate at {x}’s feet.',{help:1.2,care:.4},'x')]),
weighted(.65,'jammeddrawer','The stuck stores drawer','A warped drawer has jammed shut with tonight’s supplies inside.',0,[
  ['Pry it open',{s:-2},"The drawer comes open, but the broken runners are a write-off.",['spend']],
  ['Open the reserve and leave it stuck',{s:-3},"You serve supper from the reserve and tag the drawer for repair.",['safe']]],[
  on(0,'collects the broken runners to see where they bent.',{curious:1.6}),
  on(0,'checks that there are no splinters among the supplies.',{mission:1.5,care:.5}),
  on(1,'writes the new reserve total in the ledger.',{fair:1.4,mission:.5}),
  on(1,'asks how much an intact runner would cost.',{profit:1.6})]),
weighted(.65,'static','Static on the watch channel','The two watches can hear each other over the radio, but only in bursts of static.',0,[
  ['Fit the replacement cable',{s:-2},"The new cable restores the watch channel.",['spend','safe']],
  ['Carry the watch messages by hand',{all:-1},"Every handover means another walk down the length of the ship.",['harsh','share']]],[
  on(0,'asks for a second radio check from the far hatch.',{mission:1.6}),
  on(0,'insists on making the first clear call over the channel.',{glory:1.6}),
  on(1,'takes a longer message off {x}’s hands.',{help:1.2,care:.4},'x'),
  on(1,'counts the trips so neither watch does them all.',{fair:1.6})]),
weighted(.5,'dampstock','Damp sacks','Moisture has got into the sacks on the lowest pantry shelf. The sacks above them are still dry.',0,[
  ['Sort out the dry contents',{all:-1,s:-1},"The crew spends the watch sorting salvageable rations from the damp ones.",['harsh','share']],
  ['Discard the bottom sacks',{s:-4},"You throw out the damp sacks and move the dry ones clear of the floor.",['safe']]],[
  on(0,'weighs one pile against the other before putting anything back.',{fair:1.6}),
  on(0,'takes over a sack for {x} when their hands tire.',{help:1.2,care:.5},'x'),
  on(1,'marks how far up the moisture reached.',{mission:1.6,curious:.4}),
  on(1,'works out how much the sacks will cost to replace.',{profit:1.6})])
);

// Each follow-up names the earlier event and the one choice that can lead to it.
const after = (id,choice,...event) => ({...E(...event),after:{id,choice}});
const FOLLOW_UPS = [
after('credit',0,'leadrepair','A turn in charge','Since you put {s}’s name in the company record, they’ve been asking to lead the next repair. A worn junction on the spare line needs attention.',1,[
  ['Let {s} lead the repair',{s:2,sub:-1},"{s} takes the lead. The junction holds, and the ship can keep its spare assembly.",['creditS','burdenS']],
  ['Have the whole watch do it together',{all:-1,s:2},"The watch replaces the worn section together and keeps the spare assembly.",['share']],
  ['Use the spare assembly instead',{s:-2},"You keep the watch on its usual jobs and use up the spare assembly.",['safe','spend']]],[
  on(0,'asks {s} what they need from the tool locker.',{help:1.1,mission:.5},'s'),
  on(0,'asks whether the next repair will have a different lead.',{fair:1.6},null,'n'),
  on(1,'marks the order of the jobs so nobody does the same work twice.',{mission:1.6}),
  on(1,'makes sure the quietest person gets a job they can do.',{harmony:1.6}),
  on(2,'logs the spare assembly’s part number before it goes in.',{mission:1.6}),
  on(2,'asks what the new spare will cost at port.',{profit:1.6})]),
after('letters',1,'returnletter','A reply for one','A relay answers the urgent letter you sent for {s}. It can deliver the reply privately now, or include it in a shared pickup during the next window.',1,[
  ['Bring the reply in now',{s:-1,sub:1},"You spend a little power on a private transfer. {s} takes the reply to their bunk.",['favorS','decent']],
  ['Wait for the shared pickup',{},"You queue the reply for the next pickup, alongside anything the rest of the crew receives.",['share','safe']]],[
  on(0,'leaves {s} some space to read.',{help:1.1,care:.5},'s'),
  on(0,'asks how much power a private transfer takes.',{profit:1.5,curious:.5}),
  on(1,'checks that every bunk is on the pickup list.',{fair:1.6}),
  on(1,'offers to tell {s} as soon as the window opens.',{help:1.2,approval:.4},'s')]),
after('latch',0,'latchreview','Back at the rack','After the rest you gave them, {s} is back on watch. They point out a second rack fitted with the same latch that gave way.',1,[
  ['Have {s} walk the watch through the fault',{s:-1},"{s} shows the watch where the latch shifts. You use a spare pin to secure the second rack.",['creditS','spend']],
  ['Close the rack and use the lower shelves',{all:-1},"You tape off the rack and the crew clears space on the shelves below.",['safe','harsh']]],[
  on(0,'asks {s} to show exactly where the pin wears.',{help:.8,curious:1.3},'s'),
  on(0,'copies the pin number into the maintenance book.',{mission:1.6}),
  on(1,'takes the first turn clearing a low shelf.',{mission:1.5,approval:.5}),
  on(1,'makes sure {s} gets the lighter end of the clearing work.',{help:1.2,care:.5},'s')]),
after('sprouts',1,'sproutsupper','The taste test','The pea shoots you dried have held up in storage. The cook asks for one batch to see how well they come back in a stew.',0,[
  ['Try a batch at supper',{s:-1,all:1},"You open one batch and serve it in the stew. There’s a clean green taste through the whole pot.",['warm','share']],
  ['Keep the batches sealed',{},"You leave the bundles in stores and record how long they’ve kept.",['safe']]],[
  on(0,'saves a ladleful for the late watch before taking seconds.',{fair:1.6,care:.5}),
  on(0,'asks the cook how long the shoots took to soften.',{curious:1.6}),
  on(1,'checks the original drying dates before adding the new entry.',{mission:1.6}),
  on(1,'asks how much weight the drying saved.',{profit:1.5,curious:.5})])
];

// Raised by the crew itself when enough of them have lost faith in you. Not part of the daily cycle.
const DEPUTATION = E('deputation','The crew sends someone',"{s} knocks on your hatch. Some of the crew have had enough, and {s} has come to say so on their behalf.",1,[
  ['Hear them out and give ground',{griev:'yield',s:-3},"You listen, and agree to an extra ration at supper and a fairer share of the hard jobs.",['warm','lenient','spend']],
  ['Hear them out, but change nothing',{griev:'listen'},"You hear every word, thank {s}, and change nothing.",['honest']],
  ['Send {s} back to work',{griev:'dismiss'},"You tell {s} the ship isn't run by committee.",['order','warnS']],
  ["Dock {s}'s ration as an example",{griev:'punish',sub:-1},"{s} goes without supper, and everyone knows why.",['harsh','burdenS','order']]],[
  ['stands behind {s}.',{help:1,fair:.6},'s'],
  ['keeps well out of it.',{self:1.4,hide:.6},null,'n'],
  ['says the work comes first.',{mission:1.5}],
  ['tells you, privately, that they have no complaint.',{approval:1.6}],
  ['adds a grievance of their own.',{fair:1.2,glory:.5}],
  ['tries to calm everyone down.',{harmony:1.6}],
  ["asks what's in it for them.",{profit:1.4,self:.4}],
  ['says {s} only wants the attention.',{hurt:1,glory:.4},'s']]);

// Each trade has its own late-night work, which helps the ship a little and says something about whoever does it.
const TRADE = {
  engineer:     {t:'stays down in the engine room, nursing the drive coil.', f:{mission:1.4,curious:.5,approval:.3,self:-.7}},
  cook:         {t:"sets tomorrow's bread to prove in the galley.", f:{harmony:1,care:.6,mission:.7,self:-.6}},
  medic:        {t:'looks in on {x} before turning in.', f:{care:1.2,mission:.5,self:-.5}, help:.7},
  navigator:    {t:'stays up re-plotting the course by the stars.', f:{mission:1.2,curious:.8,self:-.6}},
  deckhand:     {t:'walks the decks on a late round.', f:{mission:1.1,approval:.5,care:.3,self:-.6}},
  quartermaster:{t:'recounts the stores, shelf by shelf.', f:{fair:1.1,mission:.7,hide:.3,self:-.5}},
  signals:      {t:'sits up with headphones on, listening to the static.', f:{curious:1.2,mission:.5,hide:.3,self:-.5}},
  pilot:        {t:'takes the night helm so the autopilot can rest.', f:{mission:1.2,glory:.5,self:-.6}}
};

// What the crew get up to among themselves. {a} and {b} are the pair, {c} a third crewmate.
const SOCIAL = {
  topics:['whose turn it was to clean the heads','a borrowed mug that came back chipped','the last of the coffee','who left the hatch open','a joke that went too far','the noise in the bunk room','a spanner that never came back','who gets the bottom bunk','somebody whistling on watch','a ration that looked bigger than the others'],
  quarrel:['{a} and {b} have words on the mess deck over {topic}.','{a} and {b} get into it over {topic}, loud enough to hear from the bridge.','{a} snaps at {b} over {topic}, and {b} snaps straight back.'],
  scuffle:['It comes to shoving, and {b} ends up against the bulkhead.','Fists fly before anyone can get between them.'],
  peace:['{c} steps between them and talks them both down.','{c} puts a mug of tea in front of each of them and makes them sit.'],
  egg:["{c} leans in the hatchway and watches, and doesn't try to stop it.",'{c} says something that only makes it worse.'],
  friends:['{a} and {b} eat together again, heads close.','{a} saves {b} the good seat in the mess.','{a} and {b} are trading jokes on the night watch.',"{a} patches {b}'s jacket without being asked."],
  cold:['{a} gets up and leaves when {b} sits down.',"{a} won't pass {b} the salt.",'{a} and {b} work the same corridor all day without a word.'],
  grumble:['You overhear {a} grumbling about you to {b}.','{a} goes quiet when you walk in, and {b} looks at the floor.'],
  defend:['When {b} starts grumbling about you, {a} tells them to give it a rest.','{a} sticks up for you when {b} mutters about your orders.']
};
// What a crewmate might tell you in private about someone else's night. {x} is whoever it was done to.
const WITNESS = {skim:'pocket a ration from stores', smuggle:"take a ration from stores and leave it in {x}'s bunk", steal:"eat {x}'s portion off the galley shelf",
  pry:'prise something loose in the engine bay', locker:"go through {x}'s locker", give:'slip their own supper to {x}',
  signal:'at a porthole, flashing a torch into the dark', sab:'coming out of your cabin'};

root.ShipContent = {DRIVES,DRIVE_KEYS,ROLES,DUTIES,N1,N2,QUIRKS,VOICES,GENERIC,HELP_X,HURT_X,TAGS,REACT,STATIONS,EVENTS,LEGACY_EVENT_COUNT,FIRST_WEIGHTED_EVENT_COUNT,FOLLOW_UPS,DEPUTATION,TRADE,SOCIAL,WITNESS};
})(typeof window !== 'undefined' ? window : globalThis);
