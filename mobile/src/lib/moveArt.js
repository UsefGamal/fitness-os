// Our own move drawings (Dec 2026), for moves neither the free photos nor
// the RepDB drawings show (content/exercise_drawings.py MOVE_ART). Each key
// has a start and an end pose on a 160 x 120 board, drawn as a stick figure
// in the style of Home's deck pictures (components/SessionArt.jsx):
//   ink:  the figure's limbs (currentColor, thick round strokes)
//   head: the figure's head, [cx, cy]
//   prop: wall, floor, bench, roller (--accent-stroke)
//   move: dashed motion hints (--accent-fill)
//   rings: circles, [cx, cy, r, 'prop' | 'move'] (a roller, breath rings)
// components/MoveArt.jsx draws them. Kept here as plain data so a test can
// check that every key the content names has both poses.

const FLOOR = 'M10 108H150';
const WALL_R = 'M138 8V108';
const WALL_L = 'M22 8V108';

export const MOVE_ART = {
  // Back flat to a wall (seen from the front), arms in a W, slide up to a Y.
  'wall-slide': [
    { prop: ['M34 8V108', 'M126 8V108', FLOOR], ink: ['M80 34 80 72', 'M80 72 70 106M80 72 90 106', 'M68 40 54 48 52 24', 'M92 40 106 48 108 24'], head: [80, 20] },
    { prop: ['M34 8V108', 'M126 8V108', FLOOR], ink: ['M80 34 80 72', 'M80 72 70 106M80 72 90 106', 'M70 38 60 20 54 4', 'M90 38 100 20 106 4'], head: [80, 20], move: ['M44 46V20M116 46V20'] },
  ],
  // Facing the wall, forearms on it, slide them up.
  'forward-wall': [
    { prop: [WALL_R, FLOOR], ink: ['M108 30 104 70', 'M104 70 100 106', 'M106 38 124 52 136 36'], head: [110, 18] },
    { prop: [WALL_R, FLOOR], ink: ['M108 30 104 70', 'M104 70 100 106', 'M106 36 124 24 136 6'], head: [110, 18], move: ['M146 40V12'] },
  ],
  // On your back, arms in a W on the floor, slide them overhead.
  'floor-slides': [
    { prop: [FLOOR], ink: ['M40 100H96', 'M96 100 118 82 140 100', 'M48 100 54 84 40 76', 'M48 100 58 92'], head: [26, 98] },
    { prop: [FLOOR], ink: ['M40 100H96', 'M96 100 118 82 140 100', 'M46 100 30 86 14 80', 'M48 100 58 92'], head: [26, 98], move: ['M44 70H20'] },
  ],
  // Chest down on an incline bench, arms hang, raise them in a Y.
  'y-bench': [
    { prop: ['M40 100 120 64', 'M120 64 124 108', 'M56 93 54 108'], ink: ['M62 82 112 58', 'M112 58 136 74 148 106', 'M70 80 70 108'], head: [52, 80] },
    { prop: ['M40 100 120 64', 'M120 64 124 108', 'M56 93 54 108'], ink: ['M62 82 112 58', 'M112 58 136 74 148 106', 'M66 78 40 60'], head: [52, 80], move: ['M60 104Q42 90 40 72'] },
  ],
  // Push-up position, arms straight: let the chest sink, then push the floor away.
  'scap-push-plus': [
    { prop: [FLOOR], ink: ['M40 76 132 98', 'M44 78 44 104', 'M132 98 144 102'], head: [30, 72] },
    { prop: [FLOOR], ink: ['M40 70Q86 66 132 98', 'M44 72 44 104', 'M132 98 144 102'], head: [30, 64], move: ['M70 52V36'] },
  ],
  // Standing, squeeze the shoulder blades back and together.
  'scap-retraction': [
    { prop: [FLOOR], ink: ['M80 32 80 72', 'M80 72 70 106M80 72 90 106', 'M64 40H96', 'M64 40 58 60 70 64M96 40 102 60 90 64'], head: [80, 18] },
    { prop: [FLOOR], ink: ['M80 32 80 72', 'M80 72 70 106M80 72 90 106', 'M68 40H92', 'M68 40 54 56 64 66M92 40 106 56 96 66'], head: [80, 18], move: ['M50 40H62M110 40H98'] },
  ],
  // Back to the wall, heels forward: lift the toes, lower slowly.
  'tibia-wall': [
    { prop: [WALL_L, FLOOR], ink: ['M34 30 40 70', 'M40 70 60 104 74 104', 'M36 38 50 62'], head: [32, 18] },
    { prop: [WALL_L, FLOOR], ink: ['M34 30 40 70', 'M40 70 60 104 72 92', 'M36 38 50 62'], head: [32, 18], move: ['M86 100V84'] },
  ],
  // Face down, arms by the hips, sweep them overhead like a snow angel.
  'snow-angel': [
    { prop: [FLOOR], ink: ['M44 98H104', 'M104 98 146 102', 'M52 96 90 92'], head: [32, 96] },
    { prop: [FLOOR], ink: ['M44 98H104', 'M104 98 146 102', 'M50 94 14 86'], head: [32, 96], move: ['M84 82Q56 64 22 74'] },
  ],
  // High plank, tap one shoulder with the other hand.
  'shoulder-taps': [
    { prop: [FLOOR], ink: ['M44 74 132 98', 'M46 76 46 104', 'M132 98 146 102', 'M50 76 56 104'], head: [32, 70] },
    { prop: [FLOOR], ink: ['M44 74 132 98', 'M46 76 46 104', 'M132 98 146 102', 'M50 78 64 90 48 76'], head: [32, 70], move: ['M70 98Q76 86 68 80'] },
  ],
  // Plank on the forearms and knees, body straight from head to knees.
  'knee-plank': [
    { prop: [FLOOR], ink: ['M44 86 108 100', 'M108 100 140 82', 'M48 88 50 104 72 104'], head: [32, 82] },
    { prop: [FLOOR], ink: ['M44 86 108 100', 'M108 100 140 82', 'M48 88 50 104 72 104'], head: [32, 82] },
  ],
  // On your back, lower back pressed down, arms and legs long and lifted.
  'hollow': [
    { prop: [FLOOR], ink: ['M56 96Q80 104 102 96', 'M102 96 146 80', 'M50 92 18 74'], head: [44, 86] },
    { prop: [FLOOR], ink: ['M56 96Q80 104 102 96', 'M102 96 148 86', 'M50 92 16 80'], head: [44, 88] },
  ],
  // Standing, roll the shoulders up, back and down.
  'shoulder-rolls': [
    { prop: [FLOOR], ink: ['M80 32 80 72', 'M80 72 70 106M80 72 90 106', 'M66 40H94', 'M66 40 62 72M94 40 98 72'], head: [80, 18] },
    { prop: [FLOOR], ink: ['M80 32 80 72', 'M80 72 70 106M80 72 90 106', 'M66 34H94', 'M66 34 62 66M94 34 98 66'], head: [80, 18], move: ['M56 46A10 10 0 1 1 58 26', 'M104 46A10 10 0 1 0 102 26'] },
  ],
  // Reach both arms up, then pull the elbows down to the ribs.
  'reach-pull': [
    { prop: [FLOOR], ink: ['M80 32 80 72', 'M80 72 70 106M80 72 90 106', 'M72 38 64 4', 'M88 38 96 4'], head: [80, 18] },
    { prop: [FLOOR], ink: ['M80 32 80 72', 'M80 72 70 106M80 72 90 106', 'M72 38 58 52 64 28', 'M88 38 102 52 96 28'], head: [80, 18], move: ['M46 12V40M114 12V40'] },
  ],
  // Forearm on a door frame at shoulder height, step through.
  'doorway': [
    { prop: ['M122 8V108', FLOOR], ink: ['M96 30 94 70', 'M94 70 84 106M94 70 104 106', 'M96 38 120 38 120 18'], head: [96, 18] },
    { prop: ['M122 8V108', FLOOR], ink: ['M90 30 86 70', 'M86 70 70 106M86 70 102 106', 'M90 38 120 38 120 18'], head: [88, 18], move: ['M76 24H56'] },
  ],
  // Upside down, feet on the wall, arms straight: the easy end of a handstand.
  'wall-handstand': [
    { prop: [WALL_R, FLOOR], ink: ['M104 56 112 18', 'M112 18 132 22', 'M102 60 96 104', 'M106 60 112 104'], head: [102, 76] },
    { prop: [WALL_R, FLOOR], ink: ['M106 56 124 16', 'M124 16 136 10', 'M104 60 100 104', 'M108 60 114 104'], head: [104, 76] },
  ],
  // Stand on one leg in front of a box, sit back onto it, stand up again.
  'box-pistol': [
    { prop: ['M24 108V80H64V108', FLOOR], ink: ['M84 32 84 70', 'M84 70 84 106', 'M84 70 108 78', 'M84 40 108 46'], head: [84, 18] },
    { prop: ['M24 108V80H64V108', FLOOR], ink: ['M62 52 66 78', 'M66 78 92 80 88 106', 'M66 78 108 72', 'M64 58 104 58'], head: [58, 40] },
  ],
  // A short round of squats and lunges.
  'lower-warmup': [
    { prop: [FLOOR], ink: ['M76 32 78 68', 'M78 68 70 106M78 68 88 106', 'M77 40 66 62M77 40 90 60'], head: [76, 18] },
    { prop: [FLOOR], ink: ['M68 52 82 78', 'M82 78 106 80 102 106', 'M70 58 104 58'], head: [64, 40] },
  ],
  // Jog in place: knees up, arms swing.
  'jog': [
    { prop: [FLOOR], ink: ['M80 30 78 64', 'M78 64 96 72 92 92', 'M78 64 72 106', 'M80 38 68 54M80 38 94 52 98 40'], head: [82, 18] },
    { prop: [FLOOR], ink: ['M80 30 78 64', 'M78 64 60 72 64 92', 'M78 64 86 106', 'M80 38 94 54M80 38 66 52 62 40'], head: [82, 18] },
  ],
  // Slow breathing, sitting tall: the rings grow on the breath in.
  'breathe': [
    { prop: [FLOOR], ink: ['M80 34 80 72', 'M80 72 52 100 92 104M80 72 108 100 68 104', 'M80 42 62 70 70 86M80 42 98 70 90 86'], head: [80, 20], rings: [[80, 20, 18, 'move']] },
    { prop: [FLOOR], ink: ['M80 34 80 72', 'M80 72 52 100 92 104M80 72 108 100 68 104', 'M80 42 62 70 70 86M80 42 98 70 90 86'], head: [80, 20], rings: [[80, 20, 18, 'move'], [80, 20, 30, 'move']] },
  ],
  // Foam roller under the thighs, roll slowly.
  'roll': [
    { prop: [FLOOR], ink: ['M40 66 44 104', 'M40 66 140 92'], head: [30, 58], rings: [[84, 87, 10, 'prop']] },
    { prop: [FLOOR], ink: ['M40 66 44 104', 'M40 66 140 92'], head: [30, 58], rings: [[118, 96, 10, 'prop']], move: ['M70 70H100'] },
  ],
};

/** The two poses for a key, or null. */
export function artPoses(key) {
  return MOVE_ART[key] || null;
}
