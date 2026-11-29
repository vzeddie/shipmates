(function (root) {
'use strict';
// Drives. `w` = what the drive values. Claims and confessions are spoken lines (no surrounding quotes).
const DRIVES = {
  self:    {name:'Self-preservation', lvl:1, prof:1, w:{self:1},
            short:'Wants to come through this comfortable and in one piece.',
            claim:"I look after myself, so nobody else has to.",
            conf:"Truth? I want to get off this ship in one piece. That's all."},
  kin:     {name:'One person', lvl:1, prof:1, w:{kin:1, self:.1},
            short:'Protects one particular crewmate above everyone else.',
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
  care:    {name:'The weakest', lvl:1, prof:1, w:{care:1, harmony:.15},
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
  {id:'coil', name:'Drive coil service', role:'engineer'},
  {id:'galley', name:'Galley deep clean', role:'cook'},
  {id:'med', name:'Medical inventory', role:'medic'},
  {id:'chart', name:'Star chart update', role:'navigator'},
  {id:'hull', name:'Hull patching', role:'deckhand'},
  {id:'cargo', name:'Cargo hold audit', role:'quartermaster'},
  {id:'array', name:'Comms array alignment', role:'signals'},
  {id:'helm', name:'Helm calibration', role:'pilot'},
  {id:'floors', name:'Scrubbing the floors', role:null},
  {id:'filters', name:'Air filter swap', role:null}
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

// Event: id, title, text, subjects (0/1/2), choices [label, fx, outcome, tags], responses [text, features, to ('s'|'o'), flag]
const E = (id,title,text,subj,ch,r) => ({id,title,text,subj,ch,r});
const EVENTS = [
E('leak','Water recycler leak','The recycler is weeping into the deck plates.',1,[
  ['Replace the seals',{s:-3},'Clean fix. It costs stores.',['spend','safe']],
  ['Everyone mops by hand',{all:-1},'The stores are safe. Everyone aches.',['harsh','share']],
  ['Leave it overnight',{risk:[.5,-6,'It gets much worse by morning.','It holds.']},'You leave it.',['gamble']]],[
  ['strips the pump down to the last washer.',{mission:1.4,curious:1.2}],
  ['chalks a mopping rota on the bulkhead.',{fair:1.8,mission:.5}],
  ['is in the bunk room when you go looking for help.',{self:1.6,hide:.8}],
  ["promises it'll be fixed by dinner, before looking at it.",{glory:1.6,approval:.8}],
  ["takes {s}'s end of the mopping.",{help:1.1,harmony:.3},'s'],
  ['turns the mopping into a race.',{harmony:1.6,glory:.7}],
  ["asks how you'd like it handled.",{approval:1.6,harmony:.4}]]),
E('fever','Fever in the bunks','{s} is running a fever.',1,[
  ['Extra rations for {s}',{s:-3,sub:2},'{s} keeps it down and rallies.',['favorS','spend']],
  ['Rest, normal share',{sub:-1},'{s} sleeps badly, but sleeps.',['share']],
  ['Keep {s} on duty',{sub:-2,s:2},'The work gets done. {s} pays for it.',['burdenS','harsh']]],[
  ['brings {s} water and stays a while.',{help:1.1,harmony:.4},'s'],
  ['moves their bunk to the far end.',{self:1.7,hide:.5}],
  ['redraws the work roster before anyone asks.',{mission:1.3,approval:.7,fair:.6}],
  ['asks that sick rations be set once, for anyone.',{fair:1.7,mission:.4}],
  ['asks {s} a lot of questions about the symptoms.',{curious:1.6,care:.5},'s'],
  ['mentions {s} skipped the filter check last week.',{hurt:1,fair:.5,glory:.3},'s'],
  ['asks who pays if the medicine runs out.',{profit:1.5,self:.6}]]),
E('salvage','Drifting cargo pod','A sealed pod tumbles past. It might hold food.',1,[
  ['Send {s} out to grab it',{sub:-1,risk:[.65,7,"It's full of tinned food.","It's empty."]},'{s} suits up.',['gamble','burdenS']],
  ['Stay on course',{},'The pod slides out of sight.',['safe']]],[
  ['checks how much fuel a grab would burn.',{mission:1.4,profit:.6,self:.3}],
  ["double-checks {s}'s suit seals.",{help:1.1},'s'],
  ["asks for whatever's inside to be listed before anyone opens it.",{fair:1.5,hide:.6,profit:.4}],
  ['is suddenly busy at the far end of the ship.',{self:1.6,hide:.6}],
  ['has their face pressed to the window the whole time.',{curious:1.8,glory:.3}],
  ['asks who the pod belonged to.',{profit:1.2,curious:.9}],
  ['starts directing the operation over the radio.',{glory:1.5,mission:.6}]]),
E('ledger','The count is off','The stores ledger and the shelves disagree.',0,[
  ['Search every bunk',{all:-1,s:2},'A few things turn up. Nobody enjoys it.',['search','harsh']],
  ['Quietly fix the numbers',{},'You correct the ledger and say nothing.',['quiet']],
  ['Put a lock on the stores',{s:-1},'It costs a little. It feels like an accusation.',['order']]],[
  ['empties their own locker onto the table first.',{fair:1.6,approval:.7}],
  ['objects to anyone going through their things.',{hide:1.6,self:.9,fair:-.3}],
  ['asks whether anyone has been going hungry.',{care:1.6,harmony:.4}],
  ['offers to do the search themselves.',{glory:1.1,approval:.9,hide:.7}],
  ['says the count can wait until the work is done.',{mission:1.4,hide:.6,harmony:.4}],
  ['suggests nobody makes a fuss over a few tins.',{harmony:1.5,hide:.8,self:.3}],
  ['asks what the missing stock was worth.',{profit:1.3,fair:.6}]]),
E('storm','Charged dust front','A dust front lies across the route.',1,[
  ['Punch straight through',{all:-1},'The hull rings for hours.',['harsh']],
  ['Go around',{s:-5},'Safe, slow and hungry.',['spend','safe']]],[
  ['takes the helm without being asked.',{mission:1.2,glory:1,approval:.4}],
  ['straps {s} in before strapping in.',{help:1.1},'s'],
  ['asks that the hard seats be swapped halfway.',{fair:1.6,self:.4}],
  ['is already in the padded seat.',{self:1.8}],
  ['asks for the log to record who was flying.',{glory:1.4,fair:.5,approval:.3}],
  ['watches the static crawl across the hull, wide-eyed.',{curious:1.7}],
  ['talks quietly to whoever looks frightened.',{harmony:1.2,care:1}]]),
E('birthday','A birthday',"It is {s}'s birthday. Someone remembered the tinned peaches.",1,[
  ['Open the peaches',{s:-2,all:1},'Sticky fingers and real laughter.',['warm','spend']],
  ['Save them',{},'You promise to celebrate on arrival.',['safe']],
  ["The tin is {s}'s",{s:-2,sub:2},'{s} eats slowly, smiling.',['favorS']]],[
  ['cuts the peaches with real care over the sizes.',{fair:1.6,harmony:.4}],
  ['gets to the tin first.',{self:1.7,profit:.3}],
  ['gives a toast that wanders into their own past.',{glory:1.6}],
  ['gives {s} a little figure twisted from scrap wire.',{help:1.1,harmony:.6},'s'],
  ['forgets to say anything to {s}.',{hurt:.9,self:.4},'s'],
  ['starts the singing, off-key on purpose.',{harmony:1.6,glory:.5}],
  ['has to be called away from the engine room to join.',{mission:1.4,curious:.5,self:.3}]]),
E('garden','Mould in the grow bay','Grey fuzz is creeping over the greens.',1,[
  ['Burn the bad trays',{s:-4},'A real loss, cleanly ended.',['spend','safe']],
  ['Scrub and hope',{all:-1,risk:[.55,5,'The greens recover. A small harvest.','The mould wins.']},'Everyone scrubs.',['gamble','harsh']]],[
  ['seals off the vents within minutes.',{mission:1.5,self:.4}],
  ['keeps {s} away from the spores.',{help:1.1},'s'],
  ['keeps a scraping of the mould in a jar.',{curious:1.8,profit:.3}],
  ['splits the scrubbing into equal sections.',{fair:1.6,mission:.4}],
  ['develops a cough and keeps their distance.',{self:1.6,hide:.4}],
  ['names the mould and makes it a crew joke.',{harmony:1.3,glory:.8}]]),
E('signal','Weak distress call','A faint call for help. Answering costs fuel and food.',0,[
  ['Answer it',{s:-5,risk:[.4,8,'A grateful freighter shares its stores.','Nobody is there when you arrive.']},'You turn the ship.',['rescue','detour']],
  ['Relay it onward',{},'You pass it on and keep going.',['safe']]],[
  ["reads the contract's small print aloud.",{mission:1.1,profit:.9,fair:.4}],
  ["can't stop looking at the radio.",{care:1.2,curious:1}],
  ['wants a show of hands.',{fair:1.3,harmony:.8}],
  ['asks what the crew gets out of it.',{self:1,profit:1.1}],
  ['has the headset on before you decide.',{glory:1.4,curious:.6,care:.3}],
  ['asks what kind of ship sends a call like that.',{curious:1.4,hide:.5}],
  ['waits for you to speak first.',{approval:1.5,harmony:.5}]]),
E('bunk','The warm bunk','The heater fails. Only one bunk stays warm.',1,[
  ['Give it to {s}',{sub:1},'{s} sleeps well.',['favorS']],
  ['Rotate it nightly',{},'Everyone gets a turn.',['share']],
  ['Spend stores on a repair',{s:-3,all:1},'Warm all round.',['spend','warm']]],[
  ['tries to pipe heat from the engine loop.',{mission:1.1,curious:1}],
  ['hands {s} a spare blanket.',{help:1.1},'s'],
  ['writes the names in order on the wall.',{fair:1.6}],
  ['is found already lying in it.',{self:1.8}],
  ['makes a show of sleeping on the floor.',{glory:1.6,approval:.4}],
  ['suggests everyone sleep in the galley together.',{harmony:1.6,care:.3}]]),
E('shift','Double shift needed','The drive coil needs watching all night.',1,[
  ['Assign {s}',{sub:-2,s:2},'{s} nods and goes.',['burdenS']],
  ['Split it between everyone',{all:-1,s:1},'Nobody sleeps enough.',['share','harsh']]],[
  ['reads the coil manual cover to cover.',{mission:1,curious:1.1}],
  ['takes the worst hours off {s}.',{help:1.2},'s'],
  ["won't agree until the hours come out even.",{fair:1.6}],
  ["explains why they're the wrong person for it.",{self:1.7}],
  ['volunteers where you can hear it.',{glory:1,approval:1.1}],
  ['suggests {s} could use the practice.',{hurt:1,mission:.3},'s']]),
E('trade','A passing trader','A trader offers food for spare parts. Refitting them is heavy work.',1,[
  ['Trade the spare parts',{s:6,all:-1},'Full shelves, sore backs.',['trade','harsh']],
  ['Decline',{},'The parts stay put.',['safe']],
  ['Trade for medicine for {s}',{s:2,sub:2,all:-1},'{s} looks better within the hour.',['trade','favorS']]],[
  ["checks which parts the ship can't do without.",{mission:1.5,fair:.3}],
  ['asks the trader about medicine for {s}.',{help:1.1},'s'],
  ['writes both sides of the deal down.',{fair:1.3,profit:.7}],
  ['asks about buying something for themselves.',{self:1.3,profit:.9}],
  ['has a quiet word with the trader by the airlock.',{profit:1.5,hide:.9}],
  ['haggles loudly, for an audience.',{glory:1.6,profit:.4}],
  ['keeps the trader away from the hold.',{hide:1.6,mission:.4}]]),
E('argument','Raised voices','{s} and the rest are snapping over small things.',1,[
  ['Call a crew meal',{s:-3,all:1},"It's hard to shout with your mouth full.",['warm','spend']],
  ['Order silence',{},'It goes quiet, not calm.',['order','harsh']]],[
  ["says there's work waiting.",{mission:1.5,self:.3}],
  ['sits beside {s} without saying much.',{help:.9,harmony:.6},'s'],
  ['makes sure each person gets to finish.',{fair:1.2,harmony:1}],
  ['puts on headphones.',{self:1.6,hide:.5}],
  ['steps into the middle of it.',{glory:1.2,harmony:.8}],
  ['keeps bringing it back to {s}.',{hurt:1.1},'s'],
  ['makes tea and a bad pun.',{harmony:1.6,care:.3}]]),
E('cat','Stowaway',"A thin ship's cat appears from the ducting.",0,[
  ['It eats with us',{s:-2,all:1},'The cat accepts these terms.',['warm','spend']],
  ['It hunts for itself',{},'The cat looks at you for a long time.',['harsh']]],[
  ['asks what it will chew through.',{mission:1.4,self:.3}],
  ['feeds it from their own bowl.',{care:1.4,harmony:.5}],
  ["works out the cat's share of the rations.",{fair:1.5,profit:.4}],
  ['keeps it away from their food.',{self:1.6}],
  ['insists it likes them best.',{glory:1.5,harmony:.4}],
  ['follows it to find out how it got aboard.',{curious:1.5,hide:-.5}],
  ['shoos it away from the hold.',{hide:1.6}]]),
E('inspect','Remote inspection','The company wants a status report tonight.',1,[
  ['Report honestly',{},'You send the real numbers.',['honest']],
  ['Pad the numbers for a bonus drop',{s:4},'A supply drop follows. So does a bad taste.',['cheat']]],[
  ["just wants it sent so it doesn't hold anything up.",{mission:1.5,harmony:.3}],
  ["asks you to mention {s}'s condition.",{help:1.1},'s'],
  ["won't put their name to anything inaccurate.",{fair:1.5,approval:-.3}],
  ['asks how the report affects pay.',{profit:1.3,self:.6}],
  ['adds a paragraph about their own work.',{glory:1.6}],
  ["offers to write it however you'd like.",{approval:1.6,hide:.3}]]),
E('frost','Frozen intake','Ice is choking the air intake.',1,[
  ['Send {s} to chip it',{sub:-2},'{s} comes back blue-lipped.',['burdenS']],
  ['Burn fuel to thaw it',{s:-4},'Costly and painless.',['spend']]],[
  ['watches the air pressure without blinking.',{mission:1.4,care:.4}],
  ["goes out in {s}'s place.",{help:1.4,glory:.3},'s'],
  ['suggests drawing straws.',{fair:1.6}],
  ['mentions an old shoulder injury.',{self:1.7}],
  ["describes how they'd have done it.",{glory:1.5}],
  ['agrees {s} is the natural choice.',{hurt:.9,approval:.5},'s'],
  ['wants a look at the ice crystals.',{curious:1.6}]]),
E('music','The old radio','Somebody gets the old radio working.',1,[
  ['Take the evening off',{all:1,s:-1},'Bad dancing happens.',['warm']],
  ['Keep working',{s:2,all:-1},'The song plays to an empty room.',['harsh']]],[
  ['keeps one eye on the gauges.',{mission:1.4,hide:.4}],
  ['pulls {s} up to dance.',{help:.9,harmony:.7},'s'],
  ['keeps a queue for choosing songs.',{fair:1.5,harmony:.3}],
  ['takes the best chair.',{self:1.7}],
  ['performs.',{glory:1.7}],
  ['opens the radio up to see why it works.',{curious:1.6}],
  ['turns it up whenever voices rise.',{harmony:1.5}]]),
E('suit','One good suit','Only one pressure suit passes its check.',1,[
  ['Repair the others',{s:-4},'Everyone can go outside again.',['spend','share']],
  ['{s} keeps the good one',{sub:1},'{s} looks relieved.',['favorS']]],[
  ['counts every patch kit aboard.',{mission:1.3,fair:.5}],
  ['makes sure {s} knows how it seals.',{help:1.1},'s'],
  ["says the suit belongs to whoever's outside.",{fair:1.5,mission:.4}],
  ['tries it on, for size.',{self:1.5,curious:.4}],
  ['offers to be the only one who goes outside.',{glory:1.4,approval:.6}],
  ['mentions what a suit like that goes for at port.',{profit:1.6}]]),
E('nav','Shortcut','A lane through the debris would save days of eating.',1,[
  ['Take the shortcut',{all:-1,risk:[.6,7,'It saves days of food.','Debris forces a long way round.',-3]},'Knuckles go white.',['gamble']],
  ['The long way',{s:-2},'Dull and safe.',['safe']]],[
  ['plots the lane twice.',{mission:1.4,approval:.3}],
  ["asks whether {s} is up to it.",{help:1.1},'s'],
  ['wants everyone to agree first.',{fair:1,harmony:1}],
  ['argues for whichever means more sleep.',{self:1.6}],
  ['asks to fly it.',{glory:1.4,curious:.6}],
  ['is plainly thrilled.',{curious:1.6,glory:.3}],
  ["says they'll back whatever you choose.",{approval:1.6,harmony:.4}]]),
E('letters','Mail window','One short burst of messages home, if you spend the power.',1,[
  ["Send everyone's letters",{s:-2,all:1},'Faces soften.',['warm','share','spend']],
  ["Only {s}'s, it's urgent",{sub:1},'{s} thanks you quietly.',['favorS']],
  ['Skip it',{},'The window closes.',['harsh']]],[
  ['checks what the power budget can stand.',{mission:1.5}],
  ['gives their word allowance to {s}.',{help:1.2},'s'],
  ['counts out the characters per person.',{fair:1.6}],
  ['writes the longest letter.',{self:1.3,glory:.6}],
  ['reads theirs aloud.',{glory:1.6,harmony:.3}],
  ['sends nothing, and watches who else does.',{hide:1.6,curious:.5}],
  ['writes to a business contact, not to family.',{profit:1.5,mission:.3}]]),
E('rats','Chewed wrappers','Something has been at the dry goods.',1,[
  ['Repack everything tonight',{all:-1},'Tedious. Effective.',['harsh']],
  ['Write off the damaged crate',{s:-4},'Gone.',['spend']]],[
  ['seals the bulkhead first.',{mission:1.5}],
  ["repacks {s}'s crates as well.",{help:1.1},'s'],
  ['logs each ruined packet.',{fair:1.3,profit:.6}],
  ['repacks their own favourites first.',{self:1.6}],
  ['builds an elaborate trap.',{curious:1.1,glory:.9}],
  ['offers to repack the hold alone.',{hide:1.6,approval:.4}]]),
E('credit','A name for the record','The company thanks “whoever fixed the pump”. It was {s}, mostly.',1,[
  ['Name {s}',{},"{s}'s name goes in the record.",['creditS']],
  ['Name the whole crew',{},"Everyone's name goes in.",['share']],
  ['Take the credit yourself',{},'The company is pleased with you.',['selfish']]],[
  ['tells everyone they helped too.',{glory:1.7}],
  ['asks only whether you were pleased.',{approval:1.7}],
  ['says the name should be whoever did the work.',{fair:1.4,help:.4},'s'],
  ['is already back at work.',{mission:1.4,self:.4,hide:.3}],
  ['mentions that {s} only did half of it.',{hurt:1,glory:.6},'s'],
  ["asks whether there's a bonus in it.",{profit:1.5,self:.4}],
  ['congratulates {s} in front of everyone.',{help:.8,harmony:.8},'s']]),
E('medicine','One dose','{s} and {o} are both ill. There is medicine for one.',2,[
  ['Medicine for {s}',{sub:2,obj:-1},'{s} recovers. {o} gets worse.',['favorS','burdenO']],
  ['Medicine for {o}',{obj:2,sub:-1},'{o} recovers. {s} gets worse.',['favorO','burdenS']],
  ['Split the dose',{sub:1,obj:1,s:-2},'Half a dose each, and the rest of the kit used up.',['share','spend']]],[
  ['argues {s} needs it more.',{help:1.2},'s'],
  ['argues {o} needs it more.',{help:1.2},'o'],
  ['suggests a coin toss.',{fair:1.5,harmony:.4}],
  ['asks how many hands the ship can spare.',{mission:1.5}],
  ["asks, quietly, whether there's any left for them.",{self:1.6}],
  ['keeps them both laughing.',{harmony:1.5,care:.4}],
  ['asks what the medicine cost.',{profit:1.3,fair:.4}]]),
E('brawl','Fists in the galley','{s} and {o} came to blows over a ration tin.',2,[
  ['Punish {s}',{sub:-1},'{s} loses a meal.',['burdenS','order']],
  ['Punish {o}',{obj:-1},'{o} loses a meal.',['burdenO','order']],
  ['Punish both',{sub:-1,obj:-1},'Both lose a meal.',['share','order']],
  ['Let it go',{},'You let it go. Somebody eats the tin.',['lenient']]],[
  ['swears {s} started it.',{hurt:1.1},'s'],
  ['swears {o} started it.',{hurt:1.1},'o'],
  ['says both get the same, whoever started it.',{fair:1.6}],
  ['says punishment wastes a pair of hands.',{mission:1.4,self:.3}],
  ['saw it all, and says nothing.',{hide:1.3,harmony:.7,self:.4}],
  ['makes them shake hands.',{harmony:1.6}],
  ['tells you exactly what happened, unasked.',{approval:1.5,fair:.5}],
  ['eats the ration tin during the confusion.',{self:1.6,profit:.3}]]),
E('anomaly','Something on the scanner','A shape on the scanner matches nothing in the catalogue. A look costs two days.',0,[
  ['Go and look',{s:-6,risk:[.5,9,'A derelict, its hold still stocked.',"It's only ice and rock."]},'You change course.',['detour','gamble','know']],
  ['Log it and move on',{},'You note the coordinates for someone else.',['safe']]],[
  ["can't look away from the scanner.",{curious:1.8}],
  ['adds up what two days would cost.',{mission:1.2,self:.5,profit:.5}],
  ["asks whether anyone else knows it's there.",{profit:1.2,curious:.4,hide:.4}],
  ['is already planning what to call it.',{glory:1.5,curious:.5}],
  ['waits to hear what you think.',{approval:1.5}],
  ["asks who's strong enough for a detour.",{care:1.4,mission:.3}],
  ['thinks some things are better left alone.',{hide:1.3,self:.6}]]),
E('notebook','A lost notebook','A notebook turns up in the galley. No name on it.',0,[
  ['Read it aloud to find the owner',{},'Pages of private thoughts. Nobody claims it.',['privacy']],
  ['Leave it on the table',{},"By morning it's gone.",['decent']]],[
  ['has read two pages before anyone stops them.',{curious:1.6,glory:.3}],
  ['slips it into a pocket.',{hide:1.6,profit:.4,curious:.4}],
  ['says nobody touches it till the owner speaks up.',{fair:1.1,harmony:.9}],
  ['brings it straight to you.',{approval:1.6,mission:.3}],
  ['shakes it to see if anything falls out.',{profit:1.3,curious:.6}],
  ['leaves it where it is and gets back to work.',{mission:1.3,self:.4}],
  ['reads a line aloud, for the laugh.',{glory:1.3,harmony:.4}]]),
E('portion','One portion over','The count came out one portion over. Somebody gets it.',1,[
  ['Give it to {s}',{sub:1},'{s} eats it.',['favorS']],
  ['Back into stores',{s:1},'It goes back on the shelf.',['safe','share']]],[
  ['says {s} should have it.',{help:1.2},'s'],
  ['says nobody, unless everyone gets one.',{fair:1.7}],
  ['explains at length why it should be theirs.',{self:1.4,glory:.5}],
  ['says it goes back on the shelf.',{mission:1.4,fair:.4}],
  ['offers to trade a cigarette for it.',{profit:1.4,self:.5}],
  ['points out {s} had seconds yesterday.',{hurt:1,fair:.6},'s']]),
E('relay','The burned relay','A relay burned out. The log says {s} was the last to touch it.',1,[
  ["Dock {s}'s ration",{sub:-1,s:1},'{s} takes it without a word.',['burdenS','order']],
  ['Fix it, no blame',{s:-2},'The relay is replaced. Nobody is named.',['warm','spend']]],[
  ["backs up {s}'s story without being asked.",{help:1.2},'s'],
  ['says they saw {s} near it, too.',{hurt:1.1},'s'],
  ['wants to see the log before anyone gets blamed.',{fair:1.3,curious:.6}],
  ['is already swapping in a spare.',{mission:1.5}],
  ['tells everyone to let it go.',{harmony:1.4,hide:.5}],
  ['spends a long time with the log file afterwards.',{hide:1.4,curious:.6}],
  ['asks what a relay costs at port.',{profit:1.4}]]),
E('drill','Lifeboat drill',"There's room in the lifeboat for every person, not every bag.",1,[
  ['Bags stay behind',{},'Grumbling, but a fast drill.',['order','share']],
  ['Everyone keeps one bag',{s:-2},'Slower. Something has to be left behind to make room.',['spend','warm']]],[
  ['is first into the boat, bag and all.',{self:1.7}],
  ['packs a bag for {s}.',{help:1.1},'s'],
  ['insists on being last into the boat.',{glory:1.3,mission:.6,care:.3}],
  ['argues about the bag rule longer than anyone.',{hide:1.4,profit:.7,self:.4}],
  ['times the drill and asks to run it again.',{mission:1.6,approval:.3}],
  ['checks everyone has the same room.',{fair:1.5}],
  ['jokes the whole way through.',{harmony:1.5}],
  ["asks how the lifeboat's engine works.",{curious:1.6}]]),
E('vote','Which way?','The crew wants a say in the route. Fast is rough. Slow is hungry.',1,[
  ['Fast and rough',{all:-1},'You decide: fast.',['order','harsh']],
  ['Slow and hungry',{s:-4},'You decide: slow.',['order','spend']],
  ['Put it to a vote',{vote:1},'They vote.',['share','lenient']]],[
  ['votes for whatever gets there first.',{mission:1.5,self:.2}],
  ['votes for whatever means less work.',{self:1.6}],
  ['says your vote should count the same as theirs.',{fair:1.6}],
  ['votes the way {s} votes.',{help:1},'s'],
  ["asks what you'd prefer before voting.",{approval:1.6}],
  ['goes round collecting votes.',{glory:1.2,harmony:.7}],
  ['votes for the route with more to see.',{curious:1.6}]]),
E('crate','Not on the manifest',"Behind a panel: a crate that isn't on the manifest.",0,[
  ['Open it',{risk:[.6,6,'Tinned food. Lots of it.','Machine parts, worthless out here.']},'You prise it open.',['search','know']],
  ['Report it',{},'You send a note to the company and leave it sealed.',['honest']],
  ['Leave it sealed',{},'You put the panel back.',['decent']]],[
  ['goes very pale.',{hide:1.7}],
  ['wants it open now.',{curious:1.5,profit:.5}],
  ["asks who'd buy whatever's in it.",{profit:1.5}],
  ["says it's not on the manifest, so not our problem.",{mission:1.2,hide:.6,self:.3}],
  ['says whatever is inside gets split.',{fair:1.5}],
  ['offers to be the one who opens it.',{glory:1.3,curious:.5}],
  ['looks to you before saying anything.',{approval:1.4,hide:.3}]]),
E('hand','Crushed hand','{s} caught a hand in the cargo lift.',1,[
  ['Full rest for {s}',{sub:1,s:-2},'{s} rests.',['favorS']],
  ['Keep working, we need hands',{sub:-1,s:2},'{s} works one-handed.',['burdenS','harsh']]],[
  ["takes over {s}'s jobs without being asked.",{help:1.3},'s'],
  ['says {s} should have watched the gap.',{hurt:1,fair:.3},'s'],
  ["fixes the lift so it can't happen again.",{mission:1.2,curious:.7}],
  ['stays well clear of the lift all week.',{self:1.6}],
  ["asks whether anyone's owed compensation.",{profit:1.2,fair:.6}],
  ["wants {s}'s jobs shared out evenly.",{fair:1.6}],
  ['fusses over {s} where everyone can see.',{help:.6,glory:1.1},'s']]),
E('word','A quiet word','You have a moment alone with {s}.',1,[
  ['Praise their work',{},'{s} takes it in.',['praiseS']],
  ['Ask what they really want',{ask:1},'You ask.',[]],
  ['Tell them to pull their weight',{},'{s} hears you out.',['warnS']]],[
  ['pretends not to listen.',{hide:1,curious:.8}],
  ['asks {s} afterwards what you talked about.',{curious:1.1,fair:.5},'s'],
  ['assumes {s} got special treatment.',{fair:1.1,hurt:.6},'s'],
  ['hovers nearby, hoping for a word too.',{approval:1.5,glory:.4}],
  ['gets on with the work.',{mission:1.3,self:.3}],
  ['finds a reason to be in the room.',{glory:1,approval:.6,curious:.4}]]),
E('sensor','A job outside','A sensor outside needs resetting. One hour in a suit. Real risk.',0,[
  ['Ask for a volunteer',{vol:1},'',['lenient']],
  ['Leave it broken',{s:-3},'You fly half-blind and burn extra fuel.',['safe','spend']]],[
  ['checks the tether lines twice.',{mission:1.4,care:.4}],
  ['is very busy with their boots.',{self:1.6}],
  ["asks whether the sensor is worth anyone's neck.",{care:1.2,self:.5,harmony:.3}],
  ['asks to watch from the airlock.',{curious:1.6}],
  ["says whoever hasn't been out yet should go.",{fair:1.5}],
  ['catches your eye, hoping to be picked.',{approval:1.5,glory:.4},null,'v'],
  ['steps forward first, loudly.',{glory:1.6},null,'v'],
  ['quietly starts suiting up.',{mission:1,care:.7,hide:.4},null,'v']]),
E('request','A private request',"{s} asks you, quietly, for an extra ration. They won't say why.",1,[
  ['Give it',{favor:1},'You slip {s} a ration.',['grantS']],
  ['Refuse',{},'{s} nods and leaves.',['refuseS']]],[]),
E('accuse','An accusation','{s} says {o} has been stealing food.',2,[
  ["Search {o}'s bunk",{accuse:'search'},'You search.',['search','burdenO']],
  ['Ask {o} directly',{accuse:'ask'},'You ask {o}.',['honest']],
  ['Dismiss it',{accuse:'dismiss'},'You tell them both to drop it.',['lenient','refuseS']]],[
  ['says {o} would never.',{help:1.1},'o'],
  ["says they've wondered about {o} too.",{hurt:1.1},'o'],
  ['says nobody gets searched unless everyone does.',{fair:1.4,hide:.7}],
  ['goes still at the word “search”.',{hide:1.6}],
  ["says it's not worth splitting the crew over.",{harmony:1.5,hide:.4}],
  ["says whatever's missing should come out of {o}'s share.",{mission:.9,fair:.6,hurt:.5},'o'],
  ["asks what you're going to do about it.",{approval:1.3,glory:.3}]]),
E('cards','A card game',"A card game starts in the galley. The stakes are tomorrow's ration.",0,[
  ['Allow it',{wager:1},'Rations change hands all night.',['lenient']],
  ['Ban gambling',{},'The cards go back in the drawer.',['order']]],[
  ['wins hand after hand.',{profit:1.6,curious:.3},null,'w'],
  ['deals, and keeps score to the crumb.',{fair:1.5,mission:.3}],
  ['sits out to save their strength.',{self:1.5,mission:.3}],
  ['plays mostly to keep everyone laughing.',{harmony:1.5}],
  ["plays mostly to watch everyone's faces.",{curious:1.2,hide:.5}],
  ['makes a show of every winning hand.',{glory:1.6}],
  ['asks you whether this is allowed.',{approval:1.4}]]),
E('cabin','A cold cabin','The reactor needs a rest. One cabin goes cold for the week.',1,[
  ["{s}'s cabin",{sub:-1},'{s} sleeps in a coat.',['burdenS']],
  ['Yours',{s:-1},'You sleep in a coat, and eat a little more to stay warm.',['captainGives']],
  ['Draw lots',{lots:1},'',['share']]],[
  ['offers to swap with {s}.',{help:1.2},'s'],
  ["says rank shouldn't decide it.",{fair:1.5}],
  ["checks their own cabin isn't on the list.",{self:1.6,hide:.3}],
  ['offers their own cabin, loudly.',{glory:1.4,approval:.3}],
  ['works out which cabin saves the most power.',{mission:1.2,curious:.6}],
  ["says they'll go along with whatever you decide.",{approval:1.4,harmony:.5}]])
];

root.ShipContent = {DRIVES,DRIVE_KEYS,ROLES,DUTIES,N1,N2,QUIRKS,VOICES,GENERIC,HELP_X,HURT_X,TAGS,REACT,STATIONS,EVENTS};
})(typeof window !== 'undefined' ? window : globalThis);
