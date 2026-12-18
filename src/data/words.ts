/**
 * Vocabulary, grouped into five tiers of increasing length / complexity.
 *  1 = 3-4 letters   2 = 5-6 letters   3 = 6-8 letters
 *  4 = 8-10 letters  5 = 10+ letters
 * All entries are lowercase ASCII, one word each.
 */
const split = (s: string): string[] => s.trim().split(/\s+/);

export type Tier = 1 | 2 | 3 | 4 | 5;

export const WORDS: Record<Tier, string[]> = {
  1: split(`
    cat dog sun run map key fire bolt jump fast zoom wind rain star moon dust void bone dark grim hunt
    bite claw fang rage doom crow wolf bear lion hawk fish frog duck deer boat road path gate wall door
    lock coin gold iron rock sand wave tide lava ice snow leaf tree seed root vine moss fern bark hill
    cave lake pond mist fog glow beam spark flip spin slam kick drop tap type word line byte code data
    grid node link loop game play life dead kill hero boss nova rush flux grit volt zero apex echo
  `),
  2: split(`
    planet rocket falcon dragon shadow silver golden market bridge castle forest desert island ocean
    river winter summer autumn spring garden window mirror candle hammer anchor basket button camera
    circle coffee cookie corner danger dinner doctor engine finger flower friend guitar helmet jungle
    ladder magnet monkey needle orange pencil pepper pillow pirate potion puzzle rabbit ribbon saddle
    school signal spider statue sunset temple ticket tomato turtle valley violin wallet wizard zombie
    zipper arrow blade blaze brave chaos crash flame ghost giant haste laser magic ninja noble power
    quest razor storm sword titan venom witch
  `),
  3: split(`
    keyboard monster thunder warrior mystery journey whisper captain freedom machine network rainbow
    lantern balance cabinet climate command diamond dolphin eclipse factory glacier harvest justice
    kingdom library monitor outpost penguin quantum reactor shelter texture umbrella vampire voyager
    warfare weather western wizardry anthem blanket chimney compass crystal digital dynamic explore
    fortress gravity horizon imagine jackpot kitchen lighting miracle nuclear orchard paradox phantom
    plastic pursuit quarter ranger sunrise tornado venture wildfire
  `),
  4: split(`
    adventure algorithm barricade blizzard catapult challenge champion chocolate classroom community
    concrete detective dimension earthquake elephant evolution fireworks gladiator hurricane invisible
    knowledge landscape lightning mechanism nightmare obstacle orchestra passenger pineapple platinum
    procedure question resistance skeleton snowstorm spaceship stampede strategy telescope territory
    triumph universe vegetable volcanic whirlwind wilderness
  `),
  5: split(`
    extraordinary juxtaposition kaleidoscope philosophical unforgettable misunderstanding revolutionary
    psychological questionnaire synchronization thunderstorm unbelievable vulnerability weatherproof
    acknowledgment bewilderment catastrophe conglomerate disappearance electromagnetic fascination
    gravitational hypothetical imagination indestructible knowledgeable manipulation neighborhood
    opportunistic parliamentary quarantine rehabilitation sophisticated transformation uncomfortable
    ventriloquist
  `),
};
