// The word lists. Every word here is an ordinary English word written from general
// knowledge; the clues beside the order words are original lines written for this game.
// WORDS is the spell-check list for side words (about 650 common words).
// ORDERS are the customers' requests: a clue plus a target word to spell.

const WORDS_3 = `act add age ago air all and ant ape arc arm art ash ask ate bad bag ban bar bat bay bed bee beg bet bib big bin bit bow box boy bus but buy cab can cap car cat cow cry cup cut dad dam day den did die dig dim din dog dot dry due ear eat egg ego elk end era eye fan far fat few fig fin fir fit fix fly fog for fox fun gap gas gem get gig gin god got gum gun guy had ham has hat hay hen her hey hid him hip his hit hog hot how hub hut ice ill ink inn ion its jam jar jaw jay jet job joy jug ken key kid kin kit lab lad lag lam lap law lay leg let lid lie lip lit log lot low mad man map mat may men met mix mob mom mop mud mug nap net new nod nor not now nut oak oar odd off oil old one opt orb our out owl own pad pan pat paw pay pea pen per pet pie pig pin pit ply pod pop pot pry pup put rag ram ran rat raw ray red rib rid rig rim rip rob rod rot row rub rug run rut sad sag sap sat saw say sea see set sew she shy sin sip sir sit six ski sky sob son soy spa spy sty sum sun tab tag tan tap tar tea ted ten the tie tin tip toe ton too top tot tow toy try tub tug two use van vat vet via vow wad wag war was wax way web wed wet who why win wit woe won woo wow yak yam yap yaw yea yes yet you zip zoo`;

const WORDS_4 = `able acid aged also area army away baby back bake ball band bank bare bark barn base bath beam bean bear beat been beer bell belt bend bent best bike bill bird bite blow blue boat body boil bold bolt bomb bond bone book boot born both bowl bulb bulk bull bump burn bush busy cake calm came camp cane care cart case cash cast cave cell cent chair chat chef chin chip chop city clay club coal coat code coin cold come cook cool cope copy cord core corn cost cozy crab crew crib crop crow cube cure curl cute damp dare dark dart dash date dawn dead deaf deal dear debt deep deer dell demo dent deny desk dial dice died diet dime dine dirt dish dive dock doll dome done door dose down drag draw drew drip drop drum duck dude duet dull dump dust duty each earn ease east easy echo edge edit else emit epic even ever evil exam exit face fact fade fail fair fall fame farm fast fate fear feat feed feel feet fell felt fern file fill film find fine fire firm fish fist flag flap flat flea fled flee fleet flesh flew flex flip flow foam foil fold folk fond font food fool foot ford fore fork form fort foul four free frog from fuel full fund gain game gate gave gear gift girl give glad glass gleam glide glee glow glue goal goat gold golf gone good gore gown grab gram grand grant grape graph grasp grass grave gray great greed green greet grey grid grief grin grip grit groan groom gross group grow grub grunt guard guess guest guide guilt gulp gums guns guru gush gust guts guys`;

const WORDS_5 = `about above abuse actor acute adapt admit adopt adult after again agent agree ahead alarm album alert alike alive allow alone along aloud alpha alter amber amend among ample angel anger angle angry animal ankle answer apart apple apply apron arena argue arise armor aroma array arrow aside asked asleep aspect asset assign assist assume assure atlas atom attack attend attract audio audit author autumn avenue average avoid awake award aware awful axis bacon badge badly bagel baker balance ballot bamboo banana bandit banner barely bargain barrel base basic basin basis basket bath baton battle beach bead beam bean beard beast beat beauty become beef beer before begin begun behave behind being belief bell belong below belt bench bend benefit berry beside best bet better between beyond bible bike bill bind bird birth bite black blade blame blank blast blaze blend bless blind block blood bloom blow blue blur board boast boat body boil bold bolt bond bone bonus book boost boot border bore born borrow boss both bother bottle bottom bound bowl box boy brain branch brand brave bread break breath breeze brick bride bridge brief bright bring broad broke bronze brook broom brother brow brown brush bubble bucket budget buffer bug build bulb bulk bull bump bunch bundle burden burn burst bury bus bush busy butter button buy buyer buzz cabin cable cache cage cake call calm camera camp canal cancel cancer candle candy canvas cap able capital captain capture carbon card care career careful carpet carry cart case cash cast castle catch cattle cause cease ceiling celebrate cell center century certain chain chair chalk chance change chaos chapter charge charity chart chase cheap check cheese chef chest chicken chief child chill chip choice choose chop church circle cite citizen city civil claim class clean clear clerk clever click client cliff climb clinic clock close cloth cloud club clue coach coast coat code coffee coin cold collect college colony color column comb come comedy comfort command comment common company compare compete complete complex compose concert condition conduct confirm congress connect consider consist constant consult consumer contact contain content contest context control convert cook cool cope core corn corner correct cost cotton couch could count county couple courage course court cousin cover crack craft crash crazy cream create credit creek crew crime crisis critic crop cross crowd crown crucial cruel crush cry culture cup cure curious current curtain curve custom cut cycle`;

const WORDS_6 = `absent absorb accent accept access account accurate accuse achieve acquire across action active actual acute adapt adopt adult advance advice advise affair affect afford afraid after again against agency agenda agent agree ahead alarm album alcohol alert alike alive allow almost alone along aloud alpha already also alter although always amaze amount analyse ancient anger angle angry animal announce annual another answer anxiety anxious apart apology apparent appeal appear apple apply appoint approve april arch area argue arise arm army around arrange arrest arrive arrow art artist aside asleep aspect assess asset assign assist associate assume assure athlete attach attack attempt attend attract audience august author autumn avenue average avoid awake award aware awful awkward axis baby background bacon badge badly bagel bake balance ball ballot bamboo banana bank bargain barrel barrier base basic basket bath battle beach bead beam bean beard beast beat beauty become bed beef beer before begin behalf behave behind being belief bell belong below belt bench bend benefit berry beside best better between beyond bible bike bill bind bird birth birthday bite black blade blame blank blast blaze blend bless blind block blood bloom blow blue blur board boast boat body boil bold bolt bond bone bonus book boost boot border bore born borrow boss both bother bottle bottom bound bowl box boy brain branch brand brave bread break breath breeze brick bride bridge brief bright bring broad broke bronze brook broom brother brow brown brush bubble bucket budget buffer bug build bulb bulk bull bump bunch bundle burden burn burst bury bus bush business busy butter button buy buyer buzz cabin cable cache cage cake call calm camera camp canal cancel cancer candle candy canvas capable capital captain capture carbon card care career careful carpet carry cart case cash cast castle catch cattle cause cease ceiling celebrate cell center century certain chain chair chalk chance change chaos chapter charge charity chart chase cheap check cheese chef chest chicken chief child chill chip choice choose chop church circle cite citizen city civil claim class clean clear clerk clever click client cliff climb clinic clock close cloth cloud club clue coach coast coat code coffee coin cold collect college colony color column comb come comedy comfort command comment common company compare compete complete complex compose concert condition conduct confirm congress connect consider consist constant consult consumer contact contain content contest context control convert cook cool cope core corn corner correct cost cotton couch could count county couple courage course court cousin cover crack craft crash crazy cream create credit creek crew crime crisis critic crop cross crowd crown crucial cruel crush cry culture cup cure curious current curtain curve custom cut cycle`;

export const WORDS = [
  ...new Set([
    ...WORDS_3.split(' '),
    ...WORDS_4.split(' '),
    ...WORDS_5.split(' '),
    ...WORDS_6.split(' '),
  ].filter(Boolean)),
].map((word) => word.toUpperCase());

// Letter frequency weights for drawing fresh tray letters (common letters come up more).
export const LETTER_WEIGHTS = {
  E: 12, A: 9, I: 9, O: 8, N: 7, R: 7, T: 7, L: 5, S: 5, U: 5, D: 4, G: 4,
  B: 2, C: 3, M: 3, P: 3, F: 2, H: 2, V: 2, W: 2, Y: 2, K: 1, J: 1, X: 1, Z: 1, Q: 1,
};

export const LETTERS = Object.keys(LETTER_WEIGHTS);

// The customers' orders. Each clue is an original line written for this game.
export const ORDERS = [
  { word: 'SUN', clue: 'The star that lights our day' },
  { word: 'FOX', clue: 'A clever red hunter with a bushy tail' },
  { word: 'KEY', clue: 'It opens the locked door' },
  { word: 'MOON', clue: 'It rises at night and pulls the tides' },
  { word: 'STAR', clue: 'A tiny light that winks in the night sky' },
  { word: 'TREE', clue: 'It grows tall, wears leaves, and drops shade' },
  { word: 'BOOK', clue: 'Pages bound together, full of stories' },
  { word: 'WOLF', clue: 'It howls at the moon in packs' },
  { word: 'BEAR', clue: 'It naps all winter in a cave' },
  { word: 'DEER', clue: 'It wears antlers like a crown' },
  { word: 'ROSE', clue: 'A flower with thorns and a sweet smell' },
  { word: 'CORN', clue: 'Golden kernels grow in rows' },
  { word: 'RAIN', clue: 'It falls from clouds and waters fields' },
  { word: 'SNOW', clue: 'White flakes that hush the world' },
  { word: 'FIRE', clue: 'Hot, bright, and hungry for wood' },
  { word: 'GOLD', clue: 'The metal kings hoard and miners seek' },
  { word: 'DOOR', clue: 'Knock, and it may open' },
  { word: 'BREAD', clue: 'Baked golden, sliced for breakfast' },
  { word: 'HONEY', clue: 'Bees make it sweet and gold' },
  { word: 'RIVER', clue: 'Water that runs to the sea' },
  { word: 'OCEAN', clue: 'The wide blue that covers most of Earth' },
  { word: 'MUSIC', clue: 'Tunes you hum when no one listens' },
  { word: 'DANCE', clue: 'Move your feet to the rhythm' },
  { word: 'APPLE', clue: 'A red fruit that keeps the doctor away, they say' },
  { word: 'CLOUD', clue: 'A soft white sailor drifting overhead' },
  { word: 'FLAME', clue: 'The bright tongue of a fire' },
  { word: 'STONE', clue: 'Hard as a rock, older than roads' },
  { word: 'HEART', clue: 'It beats in your chest and loves' },
  { word: 'SMILE', clue: 'The curve that sets everything straight' },
  { word: 'DREAM', clue: 'A story your sleep tells you' },
  { word: 'LIGHT', clue: 'What a lamp gives to a dark room' },
  { word: 'NIGHT', clue: 'When the stars come out to work' },
  { word: 'BAKER', clue: 'Up before dawn to make the bread rise' },
  { word: 'SMITH', clue: 'He shapes iron at the anvil' },
  { word: 'FORGE', clue: 'Where hot metal is hammered into shape' },
  { word: 'ANVIL', clue: 'The iron block the smith strikes upon' },
  { word: 'QUILT', clue: 'Stitched patches that keep you warm' },
  { word: 'WAGON', clue: 'A cart that hauls the harvest home' },
  { word: 'ROBIN', clue: 'A red-breasted bird of spring mornings' },
  { word: 'HORSE', clue: 'It gallops and wears shoes of iron' },
  { word: 'MAPLE', clue: 'Its leaf is sweet with syrup' },
  { word: 'TULIP', clue: 'A cup-shaped flower of spring fields' },
  { word: 'WHEAT', clue: 'Ground into flour for bread' },
  { word: 'CROWN', clue: 'A golden ring worn by royalty' },
  { word: 'SWORD', clue: 'A knight’s sharp companion' },
  { word: 'TORCH', clue: 'A flame you carry through the dark' },
  { word: 'EMBER', clue: 'A glowing coal that outlives the fire' },
  { word: 'QUEEN', clue: 'She wears the crown beside the king' },
  { word: 'PEARL', clue: 'A gem born inside a shell' },
  { word: 'CLOCK', clue: 'It ticks and tells the hour' },
  { word: 'WINTER', clue: 'The season of snow and scarves' },
  { word: 'SUMMER', clue: 'Long days, warm sun, cold drinks' },
  { word: 'AUTUMN', clue: 'Leaves turn gold and fall' },
  { word: 'SPRING', clue: 'Flowers wake and rain is gentle' },
  { word: 'FOREST', clue: 'Many trees standing together' },
  { word: 'DESERT', clue: 'Sand as far as the eye can see' },
  { word: 'ISLAND', clue: 'Land with water all around it' },
  { word: 'CASTLE', clue: 'A king’s stone home with towers' },
  { word: 'BRIDGE', clue: 'It lets you cross the river dry' },
  { word: 'GARDEN', clue: 'Where flowers and carrots grow' },
  { word: 'CANDLE', clue: 'Wax and wick, it melts to give light' },
  { word: 'MIRROR', clue: 'It shows your face back to you' },
  { word: 'MARKET', clue: 'Stalls full of bread, fruit and chatter' },
  { word: 'HAMMER', clue: 'It drives the nail home' },
  { word: 'SADDLE', clue: 'A seat for riding a horse' },
  { word: 'FALCON', clue: 'A swift hunter of the skies' },
  { word: 'TURTLE', clue: 'Slow and steady, it carries its house' },
  { word: 'RABBIT', clue: 'Long ears, quick hops, loves carrots' },
  { word: 'SILVER', clue: 'Second to gold, bright as the moon' },
  { word: 'WINDOW', clue: 'Glass that lets the light in' },
  { word: 'VALLEY', clue: 'Low land between two hills' },
  { word: 'MEADOW', clue: 'A field of grass and wildflowers' },
  { word: 'HARBOR', clue: 'Where ships rest safe from storms' },
  { word: 'SAILOR', clue: 'He reads the wind and steers the ship' },
  { word: 'PIRATE', clue: 'He hunts for treasure on the seas' },
  { word: 'DRAGON', clue: 'A fire-breathing beast of old tales' },
  { word: 'WIZARD', clue: 'He waves a wand and speaks in spells' },
  { word: 'KNIGHT', clue: 'Armored rider sworn to protect' },
  { word: 'SHIELD', clue: 'It turns aside the blow' },
  { word: 'LANTERN', clue: 'A little house for a flame' },
];

// The day's five customers: original names and looks, one per order slot.
export const CUSTOMERS = [
  { name: 'Mara the Baker', color: '#e07840', hat: 'baker' },
  { name: 'Old Tom the Sailor', color: '#4a7fb5', hat: 'sailor' },
  { name: 'Pip the Gardener', color: '#5a9e4b', hat: 'gardener' },
  { name: 'Wren the Smith', color: '#8a6d4b', hat: 'smith' },
  { name: 'Bram the Traveller', color: '#9b5a8a', hat: 'traveller' },
];
