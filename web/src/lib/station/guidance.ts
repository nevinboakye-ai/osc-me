// How to earn each mark, shown behind the info buttons and on the station guide.
// DRAFT: written from standard UK OSCE teaching and the draft rubric. Not yet clinically reviewed.
// Marking never reads this file: the rubric and engine decide marks.

import type { CommunicationItem } from "./respiratory";

export interface Guidance {
  /** One line: why this step matters. */
  why: string;
  /** Technique, in order. */
  steps: string[];
  /** What the camera must show (physical) or what must be heard (communication) for full marks. */
  fullMarks: string[];
  /** Example words. For physical steps these only help the examiner follow; they never earn the mark. */
  say?: string;
  /** Framing so the camera can see it. */
  camera?: string;
  /** Common reasons marks are lost. */
  pitfalls: string[];
  /** Where on the body map to show the target. */
  target?: "front" | "back" | "neck" | "hands" | "general";
}

export const GUIDANCE: Record<string, Guidance> = {
  intro: {
    why: "A clear start builds trust and is where examiners form their first impression.",
    steps: [
      "Wash or gel your hands.",
      "Introduce yourself with your full name and role.",
      "Confirm the patient's name and date of birth.",
      "Explain what the examination involves in plain words.",
      "Ask for consent and wait for the answer.",
    ],
    fullMarks: ["All four heard: introduction, identity check, explanation and consent.", "Two or three of them earns 1 mark."],
    say: "\"Hello, I'm Sam, a final-year medical student. Could you tell me your full name and date of birth? I've been asked to examine your chest, which means looking, feeling, tapping and listening with my stethoscope. Is that okay?\"",
    pitfalls: ["Starting to examine before consent is given.", "Saying \"I'll just have a look\" instead of explaining what you will do."],
  },
  pain_check: {
    why: "Asking about pain keeps the patient safe and comfortable throughout.",
    steps: ["Before you touch the patient, ask whether they have pain anywhere.", "If they do, say you'll be gentle and avoid that area."],
    fullMarks: ["The question about pain is heard before the examination starts."],
    say: "\"Before I start, do you have any pain anywhere?\"",
    pitfalls: ["Asking only at the end, or not at all."],
  },
  positioning: {
    why: "Sitting at 45 degrees with the chest exposed lets you inspect and examine properly.",
    steps: [
      "Sit the patient back at about 45 degrees.",
      "Expose the chest (a vest or bra is fine for OSCEs) and offer a chaperone.",
      "Stand at the patient's right side.",
    ],
    fullMarks: ["The camera sees the patient sitting at roughly 45 degrees with the chest exposed, for at least 3 seconds."],
    say: "\"Could you sit back at about 45 degrees for me, and remove your top down to your vest?\"",
    camera: "Put the phone at chest height, landscape, two to three metres away, so the whole couch and patient are in shot.",
    pitfalls: ["Patient lying flat or sitting bolt upright.", "Couch or patient cut off at the edge of the frame."],
    target: "general",
  },
  hands_asterixis: {
    why: "A flapping tremor can point to carbon dioxide retention.",
    steps: [
      "Ask the patient to stretch both arms out in front of them.",
      "Ask them to cock their wrists back, fingers spread, and hold.",
      "Watch for about 30 seconds for a flap.",
    ],
    fullMarks: ["Arms outstretched with wrists cocked back, held for at least 3 seconds in view (hold it longer in real life)."],
    say: "\"Could you hold your arms out in front of you and cock your wrists back, like you're stopping traffic? Hold that for me.\"",
    camera: "Make sure both of the patient's hands stay in shot. Don't stand between the camera and the patient.",
    pitfalls: ["Holding for only a second or two.", "Hands out of shot or blocked by your body."],
    target: "hands",
  },
  trachea: {
    why: "A deviated trachea can mean a large effusion, collapse or tension pneumothorax.",
    steps: [
      "Warn the patient it may feel slightly uncomfortable.",
      "Place your index or middle finger in the suprasternal notch.",
      "Feel whether the trachea sits centrally between the clavicles.",
    ],
    fullMarks: ["Your finger is seen resting in the suprasternal notch for at least 3 seconds."],
    say: "\"I'm going to feel the position of your windpipe. This might be a little uncomfortable.\"",
    camera: "Stand to the side, not in front, so the camera can see your hand at the base of the neck.",
    pitfalls: ["A quick touch under 3 seconds.", "Your arm or head blocking the neck from the camera."],
    target: "neck",
  },
  expansion_front: {
    why: "Reduced movement on one side points to disease on that side.",
    steps: [
      "Place both hands flat on the lower ribs, fingers spread around the sides.",
      "Bring your thumbs together in the midline, lifted slightly off the skin.",
      "Ask the patient to breathe in deeply and watch your thumbs move apart.",
    ],
    fullMarks: ["Both hands on the lower front ribs, thumbs meeting, while the patient breathes in, for at least 3 seconds."],
    say: "\"I'm going to place my hands on your chest. Could you take a big breath in for me?\"",
    camera: "Keep both of your hands in view. Lean in from the side, not from in front of the camera.",
    pitfalls: ["Hands placed too high on the chest.", "Forgetting the deep breath, so nothing moves."],
    target: "front",
  },
  percussion_front: {
    why: "Dull or hyper-resonant notes reveal fluid, consolidation or air.",
    steps: [
      "Place the middle finger of your non-dominant hand flat on the chest, in an intercostal space.",
      "Strike its middle phalanx with the tip of your dominant middle finger, from the wrist.",
      "Start at the apices and work down: upper, middle, then lower zones.",
      "Compare left and right at each level before moving down.",
    ],
    fullMarks: [
      "Visible percussion for at least 3 seconds.",
      "Both sides, compared.",
      "Upper, middle and lower zones. Missing a side or a zone earns 1 of 2 marks.",
    ],
    say: "\"I'm going to tap on your chest now.\"",
    camera: "Stand so your body doesn't hide your hands: on the far side of the patient or to one side, so every tap is visible.",
    pitfalls: ["Skipping the lower zones.", "Doing one whole side and then the other, instead of comparing level by level.", "Your back to the camera."],
    target: "front",
  },
  auscultation_front: {
    why: "Breath sounds and added sounds localise lung disease.",
    steps: [
      "Use the diaphragm and ask the patient to breathe in and out through the mouth.",
      "Listen at the apices, then upper, middle and lower zones.",
      "Compare the same spot on left and right before moving down.",
      "Listen in the axillae too.",
    ],
    fullMarks: [
      "The stethoscope is seen on the chest for at least 3 seconds.",
      "Both sides, compared.",
      "Upper, middle and lower zones. Missing a side or a zone earns 1 of 2 marks.",
    ],
    say: "\"I'm going to listen to your chest. Breathe in and out through your mouth for me.\"",
    camera: "Keep the stethoscope head visible. If you must stand in front of the patient, step to the side between placements.",
    pitfalls: ["Listening for only one breath at each spot.", "Missing the lower zones or the axillae."],
    target: "front",
  },
  expansion_back: {
    why: "Expansion at the back checks the lower lobes, which lie mostly posteriorly.",
    steps: [
      "Ask the patient to lean forward with arms folded.",
      "Place both hands flat on the lower back ribs, thumbs meeting in the midline.",
      "Ask for a deep breath in and watch your thumbs.",
    ],
    fullMarks: ["Both hands on the lower back ribs, thumbs meeting, while the patient breathes in, for at least 3 seconds."],
    say: "\"Could you lean forward and fold your arms for me? Big breath in.\"",
    camera: "When the patient leans forward, check the phone can still see their back. Rotate the patient or move round so your hands stay in shot.",
    pitfalls: ["Doing the back with your body between the camera and the patient.", "Forgetting the back entirely."],
    target: "back",
  },
  percussion_back: {
    why: "Most of the lower lobes are best examined from behind.",
    steps: [
      "With the patient leaning forward and arms folded (moves the scapulae aside), percuss from the top down.",
      "Upper, middle and lower zones, comparing left and right at each level.",
      "Avoid percussing over the scapulae.",
    ],
    fullMarks: [
      "Visible percussion on the back for at least 3 seconds.",
      "Both sides, compared.",
      "Upper, middle and lower zones. Missing a side or a zone earns 1 of 2 marks.",
    ],
    say: "\"I'm going to tap on your back now.\"",
    camera: "This is the most common blind spot. Before you start the back, check the camera can see it, not just you.",
    pitfalls: ["Hands hidden behind the patient, so nothing can be marked.", "Percussing over the scapulae."],
    target: "back",
  },
  auscultation_back: {
    why: "Crackles at the bases are often heard best from behind.",
    steps: [
      "Patient leaning forward, breathing in and out through the mouth.",
      "Listen at upper, middle and lower zones, comparing sides.",
      "Finish with the lung bases.",
    ],
    fullMarks: [
      "The stethoscope is seen on the back for at least 3 seconds.",
      "Both sides, compared.",
      "Upper, middle and lower zones. Missing a side or a zone earns 1 of 2 marks.",
    ],
    say: "\"I'm going to listen to your back. Deep breaths in and out through your mouth.\"",
    camera: "Keep the stethoscope head in view on the back. Don't let your arm or body hide it.",
    pitfalls: ["Rushing the bases.", "Standing between the camera and the patient's back."],
    target: "back",
  },
  closing: {
    why: "A good close shows you can pull the examination together like a doctor.",
    steps: [
      "Thank the patient and offer to help them get dressed.",
      "Summarise your positive and relevant negative findings.",
      "Say what you would do next: for example, a full set of observations, peak flow, sputum sample, chest X-ray.",
    ],
    fullMarks: ["Three or four of: thanks, offer to help dress, summary, further investigations. One of them earns 1 mark."],
    say: "\"Thank you, you can get dressed now. Would you like a hand? To summarise, ... To complete my examination I would like to ...\"",
    pitfalls: ["Forgetting to say what you'd do next.", "Listing findings without a conclusion."],
  },
};

export const COMMUNICATION_PHRASE: Record<CommunicationItem, string> = {
  introduces_self: "\"Hello, I'm ..., a medical student.\"",
  confirms_identity: "\"Can I check your full name and date of birth?\"",
  explains_exam: "\"I've been asked to examine your chest. That means looking, feeling, tapping and listening.\"",
  gains_consent: "\"Is that okay with you?\"",
  asks_pain: "\"Do you have any pain anywhere before I start?\"",
  thanks_patient: "\"Thank you very much.\"",
  offers_help_dressing: "\"Would you like a hand getting dressed?\"",
  summarises_findings: "\"To summarise, I examined ... and found ...\"",
  suggests_investigations: "\"To complete my examination I'd like to ... and request a chest X-ray.\"",
};
