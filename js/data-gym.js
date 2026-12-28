// Exercise library and programs.
// Program structure (exercises, sets, reps, schedule) follows the men's programs on
// weighttraining.guide. The how-to notes and drawings are our own; `link` opens the
// original page for the site's pictures and full instructions.

const S = 'https://weighttraining.guide/exercises/';
const Y = 'https://www.youtube.com/watch?v=';

// id | name | group | equipment | figure | link | how
const RAW = `
squat-db|Dumbbell squat|legs|Dumbbells|squat-db|dumbbell-squat|Hold the dumbbells at your sides. Sit back and down until your thighs are about level, then push the floor away. Week 1: no weight.
pulldown-wide|Wide-grip lat pull-down|back|Cable machine|pulldown-wide|wide-grip-lat-pull-down|Hands wider than shoulders. Pull the bar to your upper chest, elbows down, then let it rise slowly.
leg-curl|Leg curl, seated or lying|hamstrings|Machine|leg-curl|lying-leg-curl|Line your knees up with the machine's hinge. Curl your heels toward your backside, then lower slowly.
bench-db|Dumbbell bench press|chest|Dumbbells, bench|bench-db|dumbbell-bench-press|Shoulder blades pulled together, feet flat. Lower the dumbbells beside your chest and press up.
calf-stand|Machine standing calf raise|calves|Machine|calf-machine|machine-standing-calf-raise|Balls of your feet on the step. Drop your heels, then rise as high as you can and pause.
row-seated|Seated cable row|back|Cable machine|row-seated|seated-cable-row|Sit tall. Pull the handle to your belly, squeeze your shoulder blades, and reach forward again without rounding.
bicycle|Bicycle crunch|core|Mat|bicycle|bicycle-crunch|Shoulders off the floor. Bring one elbow toward the opposite knee while the other leg stretches out. Switch slowly.
press-seat-db|Seated dumbbell overhead press|shoulders|Dumbbells, bench|press-seat-db|seated-dumbbell-overhead-press|Back against the bench. Press from ear height until your arms are straight, then lower with control.
curl-db|Dumbbell curl|biceps|Dumbbells|curl-db|dumbbell-curl|Elbows stay at your sides. Curl up without swinging, lower slowly.
kickback|Dumbbell kickback|triceps|Dumbbell, bench|kickback|triceps-dumbbell-kickback|One knee and one hand on the bench, back flat. Keep your upper arm level, straighten the elbow, pause, bend again. Swap sides.
squat-bar|Barbell squat|legs|Barbell, rack|squat-bar|barbell-squat|Bar on your upper back. Brace your belly, sit down between your hips, stand up. Set the rack's safety bars.
pulldown-close|Close neutral-grip lat pull-down|back|Cable machine|pulldown-close|close-neutral-grip-lat-pull-down|Palms face each other. Pull the handle to your upper chest and keep your body still.
rdl-db|Dumbbell Romanian deadlift|hamstrings|Dumbbells|rdl-db|${Y}6BxkV9h3h2k|Slight knee bend. Push your hips back with a flat back until your hamstrings stretch, then stand tall.
pushup|Push-up|chest|Bodyweight|pushup|push-up|Body in one straight line. Lower your chest to just above the floor. Do them on your knees if you need to.
lunge|Dumbbell lunge|legs|Dumbbells|lunge|dumbbell-lunge|Step forward and lower until your back knee almost touches the floor. Push back to standing. Count each leg.
row-db|Bent-over dumbbell row|back|Dumbbell, bench|row-db|bent-over-dumbbell-row|One knee and one hand on the bench, back flat. Pull the dumbbell to your waist, elbow close. Swap sides.
press-one|Dumbbell one-arm shoulder press|shoulders|Dumbbell|press-one|dumbbell-one-arm-overhead-press|Stand tall and tighten your belly so you don't lean. Press one arm up, then swap.
calf-one|Standing dumbbell one-leg calf raise|calves|Dumbbell|calf-one|standing-dumbbell-one-leg-calf-raise|One foot on a step, the other tucked behind. Hold something for balance. Full stretch, full rise.
curl-ez|EZ bar curl|biceps|EZ bar|curl-bar|ez-bar-curl|Hold the angled part of the bar. Elbows still, no swinging.
pulldown-one|One-arm lat pull-down|back|Cable machine|pulldown-one|one-arm-lat-pull-down|Pull the handle down to your shoulder. Keep your body straight and swap arms.
bench-bar|Barbell bench press|chest|Barbell, bench|bench-bar|bench-press|Shoulder blades together, feet flat. Bar to mid-chest, press up. Use safety bars or a spotter.
press-bar|Barbell shoulder press|shoulders|Barbell|press-bar|barbell-overhead-press|Start at your collarbone. Press overhead, tuck your chin out of the way, don't arch your back.
face-pull|Cable face pull|shoulders|Cable machine, rope|face-pull|cable-face-pull|Rope at face height. Pull toward your forehead with elbows high and wide.
pushdown|Triceps rope push-down|triceps|Cable machine, rope|pushdown|triceps-push-down|Elbows pinned to your sides. Push down until your arms are straight and spread the rope.
curl-conc|Dumbbell concentration curl|biceps|Dumbbell, bench|curl-conc|concentration-curl|Sit with your elbow against your inner thigh. Curl slowly, then swap arms.
cable-twist|Cable twist|core|Cable machine|twist|cable-twist|Arms straight at chest height. Turn your upper body away from the machine, hips almost still. Both sides.
plank|Front plank|core|Mat|plank|front-plank|Elbows under shoulders, body straight, belly and glutes tight. Hold and keep breathing.
squat-front|Barbell front squat|legs|Barbell, rack|squat-front|barbell-front-squat|Bar on the front of your shoulders, elbows high. Stay upright as you squat.
lunge-rear|Dumbbell rear lunge|legs|Dumbbells|lunge-rear|dumbbell-rear-lunge|Step back instead of forward. Drop straight down, then drive up through the front heel.
rdl-bar|Barbell Romanian deadlift|hamstrings|Barbell|rdl-bar|romanian-deadlift|Bar close to your legs. Hips back, flat back, stop when your hamstrings are tight.
calf-seat|Machine seated calf raise|calves|Machine|calf-seated|seated-calf-raise|Pad on your thighs. Lower your heels fully, rise and pause at the top.
side-hip|Lying side hip raise|core|Mat|side-hip|lying-side-hip-raise|Lie on your side on one forearm. Lift your hips until your body is straight, then lower. Both sides.
lying-raise|Lying leg and hip raise|core|Bench|lying-raise|lying-leg-hip-raise|Hold the bench beside your head. Bring your knees to your chest, then curl your hips off the bench. Lower slowly with your back flat.
dead-sumo|Barbell sumo deadlift|legs|Barbell|dead-sumo|barbell-sumo-deadlift|Wide stance, toes out, hands inside your knees. Chest up, push the floor away.
pulldown-medium|Medium-grip lat pull-down|back|Cable machine|pulldown-medium|medium-grip-lat-pull-down|Hands about shoulder width. Pull to your upper chest without leaning far back.
row-twist|Seated twisting cable row|back|Cable machine|row-seated-twist|seated-twisting-cable-row|Row with one arm and turn your upper body slightly as you pull. Both sides.
curl-rev-bar|Barbell reverse curl|forearms|Barbell|curl-rev|barbell-reverse-curl|Palms face down. Go lighter than a normal curl and keep your wrists straight.
seated-raise|Seated leg raise|core|Bench|seated-raise|seated-knee-raise|Sit on the edge of a bench and lean back a little. Pull your knees in, then stretch your legs out again.
incline-rev|Incline reverse-grip dumbbell bench press|chest|Dumbbells, incline bench|incline-rev|incline-reverse-grip-dumbbell-bench-press|Bench at a low incline, palms facing you. Press up and slightly together.
rev-fly|Reverse dumbbell fly|shoulders|Dumbbells|rev-fly|bent-over-lateral-raise|Lean forward with a flat back. Raise your arms out to the sides, elbows soft. Go light.
pushup-diamond|Diamond push-up|triceps|Bodyweight|pushup-diamond|diamond-push-up|Hands close together under your chest. On your knees if you need to.
skull-db|Decline dumbbell triceps extension|triceps|Dumbbells, decline bench|skull-db|decline-dumbbell-triceps-extension|Upper arms stay still. Lower the dumbbells beside your head, then straighten.
captain|Captain's chair leg and hip raise|core|Captain's chair|captain|captains-chair-leg-and-hip-raise|Forearms on the pads. Raise your knees and curl your hips up. Don't swing.
squat-sumo|Barbell sumo squat|legs|Barbell, rack|squat-sumo|barbell-sumo-squat|Wide stance, toes out. Knees follow your toes as you sit down.
lunge-side|Dumbbell side lunge|legs|Dumbbell|lunge-side|dumbbell-side-lunge|Hold one dumbbell at your chest. Step out wide and sit into that hip while the other leg stays straight. Both sides.
thrust-one-db|Weighted one-leg hip thrust|glutes|Dumbbell, bench|thrust-one-db|weighted-one-leg-hip-thrust|Upper back on the bench, weight on your hips, one leg lifted. Push your hips up until level.
rollout|Wheel rollout|core|Ab wheel|rollout|wheel-rollout|Start on your knees. Roll out only as far as you can keep your lower back from sagging.
chop|Cable wood chop|core|Cable machine|chop|cable-wood-chop|Pull from high on one side to low on the other, arms almost straight. Both sides.
dead|Barbell deadlift|back|Barbell|dead|barbell-deadlift|Bar over mid-foot, flat back, arms straight. Push the floor away and keep the bar close.
pullup-w|Pull-up with dumbbell between feet|back|Pull-up bar, dumbbell|pullup-w|pull-up|Start without the dumbbell, or use an assisted machine. Chin over the bar, full hang at the bottom.
side-rot|Dumbbell lying external shoulder rotation|shoulders|Light dumbbell|side-rot|dumbbell-lying-external-shoulder-rotation|Lie on your side, elbow on your ribs at 90 degrees. Rotate the forearm up slowly. Very light.
press-arnold|Arnold press|shoulders|Dumbbells|press-arnold|arnold-press|Start with palms facing you. Turn your hands out as you press overhead.
dip|Triceps dip|triceps|Dip bars|dip|triceps-dip|Stay upright, elbows back. Lower until your upper arms are about level, then push up.
leg-curl-inv|Leg curl, inverse or lying|hamstrings|Pad or machine|leg-curl-inv|inverse-leg-curl|Kneel with your heels held down. Lean forward slowly with a straight body and catch yourself with your hands.
twist-up|Cable down-up twist|core|Cable machine|twist-up|cable-down-up-twist|Pull from low on one side to high on the other. Turn from your trunk. Both sides.
captain-w|Weighted captain's chair leg and hip raise|core|Captain's chair, dumbbell|captain-w|weighted-captains-chair-leg-and-hip-raise|Hold a light dumbbell between your feet. Knees up, hips curled, no swing.
row-t|T-bar row|back|T-bar or barbell|row-t|t-bar-row|Hinge with a flat back and pull the handle to your chest.
dip-w|Triceps dip with dumbbell between feet|triceps|Dip bars, dumbbell|dip-w|triceps-dip|As the normal dip, with a dumbbell held between your feet.
curl-hammer|Dumbbell cross-body hammer curl|biceps|Dumbbells|curl-hammer|cross-body-hammer-curl|Palm faces in. Curl across your body toward the other shoulder. Swap arms.
thrust-one-bar|Barbell one-leg hip thrust|glutes|Barbell, bench|thrust-one-bar|barbell-one-leg-hip-thrust|Use a pad under the bar. One foot down, one lifted. Push up until your hips are level.
plank-one|One-leg front plank|core|Mat|plank-one|one-leg-front-plank|Front plank with one foot lifted. Keep your hips level and swap legs halfway.
lateral|Dumbbell lateral raise|shoulders|Dumbbells|lateral|lateral-raise|Raise your arms out to shoulder height, elbows soft. Lower slowly. Go light.
skull-ez|Decline EZ bar skull crusher|triceps|EZ bar, decline bench|skull-bar|decline-ez-bar-skull-crusher|Upper arms still. Lower the bar toward your forehead, then straighten.
curl-incline|Incline dumbbell curl|biceps|Dumbbells, incline bench|curl-incline|incline-dumbbell-curl|Lean back on the bench and let your arms hang. Curl without moving your elbows.
bulgarian|Dumbbell Bulgarian split squat|legs|Dumbbells, bench|bulgarian|dumbbell-bulgarian-split-squat|Back foot on a bench. Drop straight down and push through the front heel. Swap legs.
cuban|Dumbbell Cuban rotation|shoulders|Light dumbbell|cuban|dumbbell-cuban-rotation|Elbow out at shoulder height. Rotate your forearm from hanging to pointing up. Very light. Swap arms.
thrust|Barbell hip thrust|glutes|Barbell, bench|thrust|barbell-hip-thrust|Upper back on the bench, padded bar on your hips. Push up, squeeze, lower.
overhead-ez|Seated overhead EZ-bar triceps extension|triceps|EZ bar, bench|overhead-seat|overhead-ez-bar-triceps-extension|Upper arms beside your ears. Lower the bar behind your head, then straighten.
hyper|Twisting hyperextension with plate|core|Hyperextension bench, plate|hyper|twisting-hyperextension|Plate on your chest. Rise until your body is straight and turn slightly, alternating sides.
bench-hammer|Hammer-grip dumbbell bench press|chest|Dumbbells, bench|bench-hammer|hammer-grip-dumbbell-bench-press|Palms face each other. Lower beside your chest and press.
low-fly|Standing incline cable fly|chest|Cable machine|low-fly|low-cable-cross-over|Handles low. Sweep your arms up and together in front of your face, elbows soft.
curl-rev-ez|EZ bar reverse curl|forearms|EZ bar|curl-bar|ez-bar-reverse-curl|Palms down on the angled grip. Elbows still.
upright|Wide-grip barbell upright row|shoulders|Barbell|upright|wide-grip-upright-row|Hands wider than shoulders. Lift until your elbows reach shoulder height, no higher.
hang-w|Hanging leg and hip raise with dumbbell|core|Pull-up bar, dumbbell|hang-w|hanging-leg-hip-raise|Hang from the bar with a light dumbbell between your feet. Knees up, hips curled.
row-inv|Weighted inverted row|back|Bar in rack, bench, plate|row-inv|weighted-inverted-row|Heels on a bench, body straight under the bar. Pull your chest to it. Start without the plate, or with your feet on the floor.
pushup-w|Weighted push-up|chest|Plate|pushup-w|weighted-push-up|Ask someone to place a plate on your upper back. You can do the hammer-grip dumbbell press instead.
kickback-cable|Cable triceps kickback|triceps|Cable machine|kickback-cable|cable-triceps-kickback|Lean forward, upper arm still, straighten the elbow behind you. Swap arms.
pallof|Cable horizontal Pallof press|core|Cable machine|pallof|cable-horizontal-pallof-press|Stand side-on to the cable. Press the handle straight out and don't let it turn you. Both sides.
row-bar|Bent-over barbell row|back|Barbell|row-bar|bent-over-barbell-row|Hinge with a flat back. Pull the bar to your lower ribs.
row-inv-under|Weighted inverted row, underhand grip|back|Bar in rack, plate|row-inv-under|weighted-inverted-row|As the inverted row, with palms facing you.
overhead-bar|Overhead barbell triceps extension|triceps|Barbell, bench|overhead-stand|overhead-barbell-triceps-extension|Sit tall, ribs down, elbows close to your head. Lower the bar behind your head, then straighten.
row-stand|Standing twisting cable row|back|Cable machine|row-stand|standing-twisting-cable-row|Split stance. Row with one arm and turn slightly. Both sides.
cable-press|One-arm standing twisting cable chest press|chest|Cable machine|cable-press|${Y}R7sABUe9_Po|Cable behind you, split stance. Press forward with one arm and turn with it. Both sides.
fly|Dumbbell fly|chest|Dumbbells, bench|fly|dumbbell-fly|Lie on the bench. Open your arms wide with soft elbows, then bring the dumbbells together above you.
decline-sit|Decline twisting sit-up|core|Decline bench|decline-sit|decline-twisting-sit-up|Feet locked in. Sit up and turn one elbow to the opposite knee. Alternate.
dead-one|Single straight-leg dumbbell deadlift|hamstrings|Dumbbells|dead-one|${Y}YMx4z7cnaUA|Balance on one leg. Tip forward with a flat back as the other leg rises behind you. Swap.
leg-ext|Leg extension|legs|Machine|leg-ext|leg-extension|Straighten your knees fully, pause, lower slowly.
hang-straight|Hanging straight leg and hip raise|core|Pull-up bar|hang-straight|hanging-straight-leg-hip-raise|Hang and raise straight legs as high as you can control. No swing.
`;

export const EXERCISES = Object.fromEntries(RAW.trim().split('\n').map((l) => {
  const [id, name, group, equip, fig, link, how] = l.split('|');
  return [id, { id, name, group, equip, fig, how, link: link.startsWith('http') ? link : `${S}${link}/` }];
}));

export const GROUPS = ['chest', 'back', 'shoulders', 'biceps', 'triceps', 'forearms', 'legs', 'hamstrings', 'glutes', 'calves', 'core'];
export const LOWER = new Set(['legs', 'hamstrings', 'glutes', 'calves']);

/* ---------- programs ---------- */
// Exercise line: id sets reps[/reps/reps] [+ = superset with the next line]
const W = (name, focus, text) => ({
  name, focus,
  items: text.trim().split('\n').map((l) => {
    const [ex, sets, reps, ss] = l.trim().split(/\s+/);
    return { ex, sets: +sets, reps: reps.split('/').map((r) => r.replace('-', '–')), ss: ss === '+' };
  }),
});
const M2 = '9-11/6-8', M3 = '9-11/6-8/3-5', M3h = '9-11/6-8/6-8';
const CALF2 = '20-25/15-20', CALF3 = '20-25/15-20/10-15', CORE2 = '20-25/25-30', CORE3 = '20-25/25-30/30-35';
const MWF = 'WXWXWXX', AB = 'WWXWWXX', ABC = 'WWWXWWX';
const B = 'https://weighttraining.guide/training-programs/';

export const PROGRAMS = [
  { id: 'b1', name: 'Beginner 1', sub: 'Full-body circuit', weeks: 3, days: MWF, circuit: true, rest: [30, 150], link: B + 'mens-beginner-weight-training-program/',
    notes: ['Do one set of every exercise in a row with 20–30 seconds between them. That is one round.', 'Rest 2–3 minutes, then do the second round.', 'Week 1: do the squat without weight.', 'Pick weights that make the last reps hard but clean.'],
    workouts: [W('A', 'Full body', `squat-db 2 15-18
      pulldown-wide 2 15-18
      leg-curl 2 15-18
      bench-db 2 15-18
      calf-stand 2 25-30
      row-seated 2 15-18
      bicycle 2 15-20
      press-seat-db 2 15-18
      curl-db 2 15-18
      kickback 2 15-18`)] },
  { id: 'b2', name: 'Beginner 2', sub: 'Full-body circuit', weeks: 3, days: MWF, circuit: true, rest: [30, 150], link: B + 'mens-beginner-weight-training-program/',
    notes: ['Same circuit idea: two rounds, 20–30 seconds between exercises, 2–3 minutes between rounds.', 'Fewer reps than before, so use a little more weight.'],
    workouts: [W('A', 'Full body', `squat-bar 2 13-15
      pulldown-close 2 13-15
      rdl-db 2 13-15
      pushup 2 13-15
      lunge 2 13-15
      row-db 2 13-15
      leg-curl 2 13-15
      press-one 2 13-15
      calf-one 2 25-30
      bicycle 2 20-25
      curl-ez 2 13-15`)] },
  { id: 'b3', name: 'Beginner 3', sub: 'Upper / lower split', weeks: 3, days: AB, rest: [30, 90], link: B + 'mens-beginner-weight-training-program/',
    notes: ['Now finish all sets of one exercise before the next.', 'Rest 20–30 seconds between sets and 60–90 seconds between exercises.'],
    workouts: [W('A', 'Upper body', `pulldown-one 2 13-15
      row-seated 2 13-15
      bench-bar 2 13-15
      press-bar 2 13-15
      face-pull 2 13-15
      pushdown 2 13-15
      curl-conc 2 13-15
      cable-twist 2 13-15
      plank 2 45-60s`), W('B', 'Lower body', `squat-front 2 13-15
      lunge-rear 2 13-15
      rdl-bar 2 13-15
      leg-curl 2 13-15
      calf-one 2 20-25
      calf-seat 2 20-25
      side-hip 2 20-25
      bicycle 2 20-25
      lying-raise 2 15-20`)] },
  { id: 'b4', name: 'Beginner 4', sub: 'Three-day split', weeks: 3, days: ABC, rest: [30, 90], deload: true, link: B + 'mens-beginner-weight-training-program/',
    notes: ['A, B, C repeat in order. Next week carries on from where you stopped.', 'Rest 20–30 seconds between sets and 60–90 seconds between exercises.'],
    workouts: [W('A', 'Back, biceps, core', `dead-sumo 2 12-14
      pulldown-medium 2 12-14
      row-twist 2 12-14
      curl-db 2 12-14
      curl-rev-bar 2 12-14
      side-hip 2 25-30
      bicycle 2 25-30
      seated-raise 2 25-30`), W('B', 'Chest, shoulders, triceps, core', `bench-bar 2 12-14
      incline-rev 2 12-14
      press-one 2 12-14
      rev-fly 2 12-14
      face-pull 2 12-14
      pushup-diamond 2 12-14
      skull-db 2 12-14
      captain 2 12-14`), W('C', 'Legs, core', `squat-sumo 2 12-14
      lunge-side 2 12-14
      thrust-one-db 2 12-14
      leg-curl 2 12-14
      calf-stand 2 20-25
      calf-seat 2 20-25
      rollout 2 10-15
      chop 2 12-14`)] },
  { id: 'm1', name: 'Muscle 1', sub: 'Three-day split', weeks: 6, days: ABC, rest: [60, 90], deload: true, link: B + 'muscle-1-weight-training-program/',
    notes: ['Rest 30–90 seconds between sets and 1–2 minutes between exercises.', 'Superset: do a set of both linked exercises before you rest.'],
    workouts: [W('A', 'Back, biceps, core', `dead 3 9-11
      pullup-w 3 9-11
      row-seated 2 9-11
      row-db 2 9-11
      curl-ez 3 9-11 +
      rollout 3 10-15
      side-rot 2 15-20`), W('B', 'Chest, shoulders, triceps, core', `bench-bar 3 9-11
      incline-rev 2 9-11
      press-arnold 2 9-11
      face-pull 3 9-11
      dip 2 9-11 +
      side-hip 2 20-25
      bicycle 3 20-25`), W('C', 'Legs, core', `squat-bar 3 9-11
      lunge 3 9-11
      leg-curl-inv 3 9-11
      calf-seat 2 20-25
      calf-stand 2 20-25 +
      twist-up 2 9-11
      captain-w 3 9-11`)] },
  { id: 'm2', name: 'Muscle 2', sub: 'Two upper / lower splits', weeks: 8, days: AB, rest: [60, 90], deload: true, link: B + 'muscle-2-weight-training-program/',
    notes: ['Odd weeks use 9–11 reps, even weeks 6–8 with more weight.', 'Odd weeks: take the last set of each exercise as far as you can in good form. Skip this on squats without a spotter.'],
    workouts: [W('A', 'Upper body', `pulldown-medium 3 ${M2}
      row-t 3 ${M2}
      bench-db 3 ${M2}
      press-seat-db 2 ${M2}
      face-pull 3 ${M2}
      dip-w 2 ${M2}
      curl-hammer 2 ${M2}`), W('B', 'Lower body', `squat-sumo 3 ${M2}
      thrust-one-bar 2 ${M2}
      leg-curl 2 ${M2}
      calf-one 3 ${CALF2}
      side-hip 2 ${CORE2}
      bicycle 3 ${CORE2}
      plank-one 2 60-90s`), W('C', 'Upper body', `row-twist 3 ${M2}
      bench-bar 3 ${M2}
      incline-rev 2 ${M2}
      lateral 2 ${M2}
      rev-fly 3 ${M2}
      skull-ez 2 ${M2}
      curl-incline 3 ${M2}`), W('D', 'Lower body', `rdl-bar 3 ${M2}
      bulgarian 2 ${M2}
      leg-curl 2 ${M2}
      calf-seat 3 ${CALF2}
      chop 2 ${M2}
      captain-w 3 ${M2}
      rollout 2 10-15/15-20`)] },
  { id: 's1', name: 'Muscle and Strength 1', sub: 'Pull / push split', weeks: 12, days: AB, rest: [90, 120], deload: true, link: B + 'muscle-and-strength-1-weight-training-program/',
    notes: ['Three-week cycle: 9–11 reps, then 6–8, then 3–5 for strength.', 'Strength weeks: rest 2–5 minutes between sets.', 'First week of each cycle: a dropset on the last set, where it is safe.'],
    workouts: [W('A', 'Pull', `dead 3 ${M3}
      leg-curl 2 ${M3}
      row-seated 3 ${M3}
      rev-fly 3 ${M3}
      curl-ez 3 ${M3}
      cuban 2 15-20/15-20/10-15
      bicycle 3 ${CORE3}`), W('B', 'Push', `lunge 3 ${M3}
      thrust 2 ${M3}
      calf-stand 3 ${CALF3}
      bench-bar 3 ${M3}
      incline-rev 2 ${M3}
      overhead-ez 2 ${M3}
      plank-one 2 60-90s/60-90s/90-120s`), W('C', 'Pull', `pullup-w 3 ${M3}
      row-db 2 ${M3}
      face-pull 3 ${M3h}
      curl-db 3 ${M3}
      captain-w 3 ${M3h}
      rollout 3 10-15/15-20/15-20
      hyper 2 ${M3h}`), W('D', 'Push', `squat-bar 3 ${M3}
      calf-seat 3 ${CALF3}
      bench-hammer 3 ${M3}
      low-fly 2 ${M3}
      press-one 2 ${M3}
      pushdown 2 ${M3}
      side-hip 2 ${CORE3}`)] },
  { id: 's2', name: 'Muscle and Strength 2', sub: 'Five workouts', weeks: 9, days: ABC, rest: [90, 120], deload: true, link: B + 'muscle-and-strength-2-weight-training-program/',
    notes: ['Three-week cycle: 9–11 reps, then 6–8, then 3–5 for strength.', 'First week of each cycle: on the last set stop, wait 15–20 seconds and go again. Not on squats without a spotter.'],
    workouts: [W('A', 'Back, biceps, core', `pullup-w 3 ${M3}
      row-twist 3 ${M3}
      curl-ez 2 ${M3}
      curl-rev-ez 2 ${M3}
      side-rot 2 15-20/15-20/10-15
      bicycle 3 ${CORE3}
      side-hip 2 ${CORE3}`), W('B', 'Chest, shoulders, triceps, core', `bench-bar 3 ${M3}
      incline-rev 3 ${M3}
      press-bar 3 ${M3}
      upright 2 ${M3}
      face-pull 3 ${M3h}
      dip-w 2 ${M3}
      plank-one 2 60-90s/60-90s/90-120s`), W('C', 'Legs, core', `squat-bar 3 ${M3}
      lunge-side 2 ${M3}
      leg-curl 3 ${M3}
      calf-stand 3 ${CALF3}
      calf-seat 2 ${CALF3}
      hang-w 3 ${M3h}
      cable-twist 2 ${M3h}`), W('D', 'Upper body', `row-inv 3 ${M3}
      pulldown-one 2 ${M3}
      pushup-w 3 ${M3}
      low-fly 2 ${M3}
      rev-fly 3 ${M3}
      kickback-cable 3 ${M3}
      curl-incline 2 ${M3}`), W('E', 'Lower body', `dead 3 ${M3}
      bulgarian 2 ${M3}
      thrust 2 ${M3}
      leg-curl 2 ${M3}
      calf-stand 3 ${CALF3}
      rollout 3 10-15/15-20/15-20
      pallof 2 ${M3h}`)] },
  { id: 's3', name: 'Muscle and Strength 3', sub: 'Supersets', weeks: 12, days: AB, rest: [90, 120], deload: true, link: B + 'muscle-and-strength-3-weight-training-program/',
    notes: ['Linked exercises are supersets: one set of each, then rest 1–2 minutes (2–5 in strength weeks).', 'Three-week cycle: 9–11 reps, then 6–8, then 3–5 for strength.'],
    workouts: [W('A', 'Upper body, core', `row-bar 2 ${M3} +
      bench-bar 2 ${M3}
      row-inv-under 2 ${M3} +
      pushup-w 2 ${M3}
      pulldown-medium 3 ${M3} +
      press-one 3 ${M3}
      curl-db 2 ${M3} +
      overhead-bar 2 ${M3}
      plank-one 2 60-90s/60-90s/90-120s`), W('B', 'Lower body, core', `squat-bar 3 ${M3} +
      rdl-db 3 ${M3}
      lunge 2 ${M3} +
      bicycle 2 ${CORE3}
      thrust 2 ${M3} +
      captain-w 2 ${M3h}
      calf-stand 3 ${CALF3} +
      rollout 3 10-15/15-20/15-20`), W('C', 'Upper body', `row-seated 3 ${M3} +
      dip-w 3 ${M3}
      row-stand 2 ${M3} +
      cable-press 2 ${M3}
      rev-fly 2 ${M3} +
      fly 2 ${M3}
      curl-rev-bar 2 ${M3} +
      pushdown 2 ${M3}
      face-pull 3 ${M3h}`), W('D', 'Lower body, core', `dead 3 ${M3} +
      decline-sit 3 ${CORE3}
      bulgarian 2 ${M3} +
      dead-one 2 ${M3}
      leg-ext 2 ${M3h} +
      leg-curl 2 ${M3}
      calf-seat 3 ${CALF3} +
      hang-straight 3 9-11/12-14/15-18`)] },
];
