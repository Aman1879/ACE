export function normalizeClassNumber(gradeRaw) {
  const num = parseInt(String(gradeRaw || '3').replace(/[^0-9]/g, ''), 10);
  if (Number.isNaN(num) || num < 3) return 3;
  if (num > 10) return 10;
  return num;
}

export function getClassBand(gradeRaw) {
  const num = normalizeClassNumber(gradeRaw);
  if (num <= 5) return '3-5';
  if (num <= 8) return '6-8';
  return '9-10';
}

export function getClassBandLabel(band) {
  switch (band) {
    case '3-5':
      return 'Class 3–5 (Primary Scholar)';
    case '6-8':
      return 'Class 6–8 (Middle School)';
    case '9-10':
      return 'Class 9–10 (Board Prep)';
    default:
      return 'Class 3–5 (Primary Scholar)';
  }
}

const randInt = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;

function shuffleArray(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function buildNumericOptions(correct) {
  const opts = new Set([correct]);
  const offsets = [-12, -10, -6, -4, -3, -2, -1, 1, 2, 3, 4, 6, 10, 12];
  let safety = 0;
  while (opts.size < 4 && safety < 50) {
    safety += 1;
    const candidate = correct + offsets[randInt(0, offsets.length - 1)];
    if (candidate >= 0) opts.add(candidate);
  }
  while (opts.size < 4) {
    opts.add(correct + opts.size + 1);
  }
  return shuffleArray(Array.from(opts)).map(String);
}

/**
 * Generates endless age-matched Math problems including Addition, Subtraction,
 * Multiplication, Division, Word Problems, and BODMAS tailored to student class.
 */
export function generateMathProblem(classBand, topic = 'mix') {
  const modePool =
    classBand === '3-5'
      ? ['addition', 'subtraction', 'multiplication', 'bodmas', 'word']
      : classBand === '6-8'
      ? ['bodmas', 'multiplication', 'algebra', 'percentage', 'word']
      : ['bodmas', 'algebra', 'percentage', 'word'];

  const chosenTopic =
    topic === 'mix' || !modePool.includes(topic)
      ? modePool[randInt(0, modePool.length - 1)]
      : topic;

  let question = '';
  let answer = 0;
  let explanation = '';
  let label = 'Maths';

  if (chosenTopic === 'addition') {
    const max = classBand === '3-5' ? 350 : 950;
    const a = randInt(25, max);
    const b = randInt(18, max);
    answer = a + b;
    question = `${a} + ${b} = ?`;
    explanation = `Adding ${a} and ${b} equals ${answer}.`;
    label = 'Addition';
  } else if (chosenTopic === 'subtraction') {
    const max = classBand === '3-5' ? 420 : 990;
    const a = randInt(80, max);
    const b = randInt(4, a - 2);
    answer = a - b;
    question = `${a} - ${b} = ?`;
    explanation = `Subtracting ${b} from ${a} leaves ${answer}.`;
    label = 'Subtraction';
  } else if (chosenTopic === 'multiplication') {
    const maxA = classBand === '3-5' ? 16 : 25;
    const maxB = classBand === '3-5' ? 12 : 18;
    const a = randInt(2, maxA);
    const b = randInt(2, maxB);
    answer = a * b;
    question = `${a} × ${b} = ?`;
    explanation = `${a} multiplied by ${b} is ${answer}.`;
    label = 'Multiplication';
  } else if (chosenTopic === 'bodmas') {
    if (classBand === '3-5') {
      const a = randInt(4, 24);
      const b = randInt(2, 9);
      const c = randInt(2, 8);
      if (Math.random() > 0.45) {
        answer = a + b * c;
        question = `Solve using BODMAS: ${a} + ${b} × ${c}`;
        explanation = `Multiply first: ${b} × ${c} = ${b * c}. Then add ${a}: ${a} + ${b * c} = ${answer}.`;
      } else {
        const x = randInt(6, 18);
        const y = randInt(2, 8);
        const z = randInt(2, 6);
        answer = (x + y) * z;
        question = `Solve using BODMAS: (${x} + ${y}) × ${z}`;
        explanation = `Brackets first: ${x} + ${y} = ${x + y}. Then multiply: ${x + y} × ${z} = ${answer}.`;
      }
    } else {
      const q = randInt(3, 12);
      const div = randInt(2, 6);
      const sumInner = q * div;
      const partA = randInt(6, sumInner - 4);
      const partB = sumInner - partA;
      const mult = randInt(2, 8);
      const tail = randInt(2, 15);
      answer = (sumInner / div) * mult + tail;
      question = `Solve using BODMAS: (${partA} + ${partB}) ÷ ${div} × ${mult} + ${tail}`;
      explanation = `Brackets: ${partA} + ${partB} = ${sumInner}. Division: ${sumInner} ÷ ${div} = ${q}. Multiplication: ${q} × ${mult} = ${q * mult}. Addition: ${q * mult} + ${tail} = ${answer}.`;
    }
    label = 'BODMAS';
  } else if (chosenTopic === 'percentage') {
    const pcts = [10, 20, 25, 50, 75];
    const pct = pcts[randInt(0, pcts.length - 1)];
    const base = randInt(2, 20) * 20;
    answer = (pct * base) / 100;
    question = `What is ${pct}% of ${base}?`;
    explanation = `(${pct} ÷ 100) × ${base} = ${answer}.`;
    label = 'Percentage';
  } else if (chosenTopic === 'algebra') {
    const x = randInt(3, 18);
    const m = randInt(2, 7);
    const k = randInt(4, 20);
    const rhs = m * x + k;
    answer = x;
    question = `Find x if ${m}x + ${k} = ${rhs}`;
    explanation = `${m}x = ${rhs} - ${k} = ${rhs - k}, so x = ${rhs - k} ÷ ${m} = ${x}.`;
    label = 'Algebra';
  } else {
    // Word problems
    if (classBand === '3-5') {
      const boxes = randInt(4, 12);
      const perBox = randInt(6, 15);
      const extra = randInt(3, 10);
      answer = boxes * perBox + extra;
      question = `A library has ${boxes} shelves with ${perBox} books each, plus ${extra} books on a table. Total books?`;
      explanation = `(${boxes} × ${perBox}) + ${extra} = ${boxes * perBox} + ${extra} = ${answer} books.`;
    } else {
      const speed = randInt(30, 80);
      const hrs = randInt(2, 6);
      answer = speed * hrs;
      question = `A school bus travels at ${speed} km/h for ${hrs} hours. How far does it travel (km)?`;
      explanation = `Distance = Speed × Time = ${speed} × ${hrs} = ${answer} km.`;
    }
    label = 'Word Problem';
  }

  return {
    id: `math-${Date.now()}-${Math.random()}`,
    subject: 'maths',
    topicLabel: label,
    question,
    options: buildNumericOptions(answer),
    answer: String(answer),
    explanation,
  };
}

/**
 * Generates 3 unique-value bubbles with Multiplication, Subtraction, and Addition
 * for the 12-second Bubble Ascending Game.
 */
export function generateBubbleRound(classBand) {
  const ops = ['multiplication', 'subtraction', 'addition'];
  let attempts = 0;

  while (attempts < 40) {
    attempts += 1;
    const bubbles = ops.map((op, idx) => {
      if (op === 'multiplication') {
        const maxA = classBand === '3-5' ? 12 : 18;
        const maxB = classBand === '3-5' ? 9 : 14;
        const a = randInt(2, maxA);
        const b = randInt(2, maxB);
        return {
          id: `b-${idx}`,
          op: 'Multiplication',
          expr: `${a} × ${b}`,
          value: a * b,
        };
      }
      if (op === 'subtraction') {
        const minTop = 25;
        const maxTop = classBand === '3-5' ? 95 : 180;
        const a = randInt(minTop, maxTop);
        const b = randInt(5, a - 3);
        return {
          id: `b-${idx}`,
          op: 'Subtraction',
          expr: `${a} - ${b}`,
          value: a - b,
        };
      }
      const minAdd = 10;
      const maxAdd = classBand === '3-5' ? 65 : 120;
      const a = randInt(minAdd, maxAdd);
      const b = randInt(minAdd, maxAdd);
      return {
        id: `b-${idx}`,
        op: 'Addition',
        expr: `${a} + ${b}`,
        value: a + b,
      };
    });

    const uniqueVals = new Set(bubbles.map((b) => b.value));
    if (uniqueVals.size === 3) {
      const sortedValues = [...bubbles].sort((x, y) => x.value - y.value).map((b) => b.id);
      return {
        bubbles: shuffleArray(bubbles),
        ascendingIds: sortedValues,
      };
    }
  }

  // Deterministic fallback guaranteed distinct
  return {
    bubbles: shuffleArray([
      { id: 'b-0', op: 'Multiplication', expr: '4 × 3', value: 12 },
      { id: 'b-1', op: 'Subtraction', expr: '25 - 7', value: 18 },
      { id: 'b-2', op: 'Addition', expr: '5 + 4', value: 9 },
    ]),
    ascendingIds: ['b-2', 'b-0', 'b-1'],
  };
}

// ─── Class-Matched Science (GS), English & GK Question Banks ────────────────
const SCIENCE_BANK = {
  '3-5': [
    { q: 'What gas do green plants take in to make food during photosynthesis?', options: ['Oxygen', 'Carbon dioxide', 'Nitrogen', 'Helium'], answer: 'Carbon dioxide', exp: 'Plants use sunlight, water, and carbon dioxide to prepare food.' },
    { q: 'Which planet in our solar system is known as the Red Planet?', options: ['Venus', 'Mars', 'Jupiter', 'Saturn'], answer: 'Mars', exp: 'Mars looks reddish because its soil contains iron oxide (rust).' },
    { q: 'What are the three states of matter?', options: ['Solid, Liquid, Gas', 'Hot, Warm, Cold', 'Rock, Sand, Water', 'Iron, Gold, Wood'], answer: 'Solid, Liquid, Gas', exp: 'Matter commonly exists as solid, liquid, or gas.' },
    { q: 'Which organ pumps blood to all parts of our body?', options: ['Brain', 'Lungs', 'Heart', 'Kidney'], answer: 'Heart', exp: 'The heart acts as a muscular pump pushing blood through vessels.' },
    { q: 'Which vitamin is mainly obtained from sunlight?', options: ['Vitamin A', 'Vitamin C', 'Vitamin D', 'Vitamin B12'], answer: 'Vitamin D', exp: 'Sunlight helps our skin produce Vitamin D for strong bones.' },
    { q: 'The boiling point of pure water at sea level is ___.', options: ['50°C', '100°C', '0°C', '120°C'], answer: '100°C', exp: 'Pure water boils at 100 degrees Celsius at standard pressure.' },
  ],
  '6-8': [
    { q: 'Which organelle is known as the powerhouse of a cell?', options: ['Nucleus', 'Mitochondria', 'Ribosome', 'Vacuole'], answer: 'Mitochondria', exp: 'Mitochondria generate ATP energy required for cell activities.' },
    { q: 'What is the chemical symbol for Sodium?', options: ['So', 'S', 'Na', 'Sd'], answer: 'Na', exp: 'Sodium comes from the Latin word "Natrium", so its symbol is Na.' },
    { q: 'Which instrument is used to measure electric current?', options: ['Voltmeter', 'Barometer', 'Ammeter', 'Thermometer'], answer: 'Ammeter', exp: 'Ammeter measures current in Amperes.' },
    { q: 'Acids turn blue litmus paper ___.', options: ['Green', 'Yellow', 'Red', 'White'], answer: 'Red', exp: 'Acidic solutions turn blue litmus red, while bases turn red litmus blue.' },
  ],
  '9-10': [
    { q: 'What is the SI unit of Force?', options: ['Joule', 'Watt', 'Newton', 'Pascal'], answer: 'Newton', exp: 'Force = mass × acceleration, measured in Newtons (N).' },
    { q: 'Which gas forms about 78% of Earth’s atmosphere?', options: ['Oxygen', 'Nitrogen', 'Carbon dioxide', 'Argon'], answer: 'Nitrogen', exp: 'Air consists of roughly 78% Nitrogen and 21% Oxygen.' },
    { q: 'What is the pH value of pure neutral water at 25°C?', options: ['0', '5', '7', '14'], answer: '7', exp: '7 is neutral; below 7 is acidic and above 7 is basic.' },
    { q: 'DNA stands for ___.', options: ['Deoxyribonucleic Acid', 'Dual Nuclear Acid', 'Dioxide Nitric Acid', 'Dynamic Nerve Acid'], answer: 'Deoxyribonucleic Acid', exp: 'DNA carries genetic instructions in living organisms.' },
  ],
};

const ENGLISH_BANK = {
  '3-5': [
    { q: 'Complete in Past Tense: "Yesterday, Aarav ___ his homework early."', options: ['finish', 'finishes', 'finished', 'finishing'], answer: 'finished', exp: '"Yesterday" signals Past Tense, so we use "finished".' },
    { q: 'Complete in Present Continuous Tense: "The children ___ in the park right now."', options: ['is playing', 'are playing', 'was playing', 'played'], answer: 'are playing', exp: 'Plural subject "children" takes "are playing" in present continuous.' },
    { q: 'Identify the CORRECT sentence:', options: ['She go to school every day.', 'She goes to school every day.', 'She going to school every day.', 'She gone to school every day.'], answer: 'She goes to school every day.', exp: 'With "She" in present tense, use "goes".' },
    { q: 'Which word is a Noun in: "The brave dog barked loudly"?', options: ['brave', 'dog', 'barked', 'loudly'], answer: 'dog', exp: '"Dog" names an animal, making it a noun.' },
    { q: 'Complete the Past Tense sentence: "Last week, we ___ to the science museum."', options: ['go', 'goes', 'went', 'going'], answer: 'went', exp: 'The irregular past tense of "go" is "went".' },
    { q: 'Which sentence is INCORRECT?', options: ['Birds fly in the sky.', 'He are my best friend.', 'They read books daily.', 'We won the quiz!'], answer: 'He are my best friend.', exp: 'Singular "He" must use "is", not "are".' },
  ],
  '6-8': [
    { q: 'Select the Past Perfect Tense sentence:', options: ['She writes a letter.', 'She had written a letter before noon.', 'She is writing a letter.', 'She will write a letter.'], answer: 'She had written a letter before noon.', exp: 'Past Perfect uses "had + past participle (written)".' },
    { q: 'Spot the grammatically CORRECT sentence:', options: ['Neither of the boys have arrived.', 'Neither of the boys has arrived.', 'Neither of the boys are arrive.', 'Neither of the boys were arriving soon.'], answer: 'Neither of the boys has arrived.', exp: '"Neither" takes a singular verb ("has").' },
    { q: 'Complete: "By the time we reached the station, the train ___."', options: ['left', 'has left', 'had left', 'leaves'], answer: 'had left', exp: 'An earlier past action before another past event uses Past Perfect ("had left").' },
    { q: 'Synonym of "Diligent" is:', options: ['Lazy', 'Hardworking', 'Careless', 'Quiet'], answer: 'Hardworking', exp: '"Diligent" means showing careful, steady effort.' },
  ],
  '9-10': [
    { q: 'Choose the sentence in Passive Voice:', options: ['The student solved the problem.', 'The problem was solved by the student.', 'The student is solving the problem.', 'Students solve problems daily.'], answer: 'The problem was solved by the student.', exp: 'Passive voice places the object first with "was + past participle".' },
    { q: 'Select the grammatically CORRECT sentence:', options: ['If I was you, I would study.', 'If I were you, I would study.', 'If I am you, I would study.', 'If I were you, I will study.'], answer: 'If I were you, I would study.', exp: 'Second conditional wishes/hypotheticals use subjunctive "were" with "would".' },
    { q: 'Complete: "No sooner had the bell rung ___ the students stood up."', options: ['when', 'than', 'then', 'that'], answer: 'than', exp: '"No sooner ... than" is the standard correlative pair.' },
  ],
};

const GK_BANK = {
  '3-5': [
    { q: 'Who is known as the "Missile Man of India"?', options: ['C.V. Raman', 'Dr. A.P.J. Abdul Kalam', 'Vikram Sarabhai', 'Homi Bhabha'], answer: 'Dr. A.P.J. Abdul Kalam', exp: 'Former President Dr. A.P.J. Abdul Kalam led India’s missile & space initiatives.' },
    { q: 'Which is the largest continent in the world?', options: ['Africa', 'Europe', 'Asia', 'Australia'], answer: 'Asia', exp: 'Asia is the largest continent by both land area and population.' },
    { q: 'Which festival is known as the Festival of Lights?', options: ['Holi', 'Diwali', 'Pongal', 'Baisakhi'], answer: 'Diwali', exp: 'Diwali celebrates light over darkness with diyas and lamps.' },
    { q: 'How many states are there in India currently?', options: ['25', '28', '29', '30'], answer: '28', exp: 'India has 28 states and 8 Union Territories.' },
    { q: 'Which river is known as the longest river in India?', options: ['Yamuna', 'Ganga', 'Godavari', 'Kaveri'], answer: 'Ganga', exp: 'The Ganga is India’s longest river flowing over 2,500 km.' },
  ],
  '6-8': [
    { q: 'Who composed the Indian National Anthem "Jana Gana Mana"?', options: ['Bankim Chandra Chatterjee', 'Rabindranath Tagore', 'Sarojini Naidu', 'Subramania Bharati'], answer: 'Rabindranath Tagore', exp: 'Nobel laureate Rabindranath Tagore wrote Jana Gana Mana.' },
    { q: 'Which planet has the prominent ring system?', options: ['Mars', 'Mercury', 'Saturn', 'Venus'], answer: 'Saturn', exp: 'Saturn is famous for its bright icy and rocky rings.' },
    { q: 'Where is the headquarters of ISRO located?', options: ['Hyderabad', 'Bengaluru', 'Pune', 'Sriharikota'], answer: 'Bengaluru', exp: 'ISRO is headquartered in Bengaluru, Karnataka.' },
  ],
  '9-10': [
    { q: 'Which Article of the Indian Constitution abolishes Untouchability?', options: ['Article 14', 'Article 17', 'Article 21', 'Article 32'], answer: 'Article 17', exp: 'Article 17 guarantees the abolition of untouchability.' },
    { q: 'Who was the first Indian citizen to win a Nobel Prize?', options: ['C.V. Raman', 'Rabindranath Tagore', 'Amartya Sen', 'Mother Teresa'], answer: 'Rabindranath Tagore', exp: 'He won the Nobel Prize in Literature in 1913 for Gitanjali.' },
  ],
};

export function getSubjectQuestions(subject, classBand) {
  if (subject === 'maths') {
    return Array.from({ length: 6 }, () => generateMathProblem(classBand, 'mix'));
  }
  const sourceMap =
    subject === 'science' ? SCIENCE_BANK : subject === 'english' ? ENGLISH_BANK : GK_BANK;
  const list = sourceMap[classBand] || sourceMap['3-5'];
  return shuffleArray(list).map((item, idx) => ({
    id: `${subject}-${classBand}-${idx}-${Math.random()}`,
    subject,
    topicLabel: subject === 'science' ? 'General Science' : subject === 'english' ? 'English Grammar' : 'General Knowledge',
    question: item.q,
    options: item.options,
    answer: item.answer,
    explanation: item.exp,
  }));
}

// ─── English Interactive Brain Games Data (By Class Level) ───────────────────
const ENGLISH_ARENA_BANK = {
  '3-5': [
    {
      type: 'scramble',
      prompt: 'Make a proper sentence using all these words:',
      tenseHint: 'Past Tense',
      words: ['planted', 'garden.', 'in', 'We', 'flowers', 'the'],
      correctSentence: 'We planted flowers in the garden.',
    },
    {
      type: 'complete',
      prompt: 'Complete in Past Tense:',
      tenseHint: 'Past Tense',
      sentence: 'Last Sunday, Aarav ___ a colorful kite on the terrace.',
      options: ['fly', 'flew', 'flies', 'flying'],
      answer: 'flew',
    },
    {
      type: 'correct_check',
      prompt: 'Is this sentence CORRECT or INCORRECT?',
      tenseHint: 'Present Tense Check',
      statement: 'The teacher explains the maths sum clearly to everyone.',
      options: ['Correct', 'Incorrect'],
      answer: 'Correct',
      reason: 'Singular subject "The teacher" pairs properly with singular verb "explains".',
    },
    {
      type: 'scramble',
      prompt: 'Arrange the words into a meaningful sentence:',
      tenseHint: 'Present Tense',
      words: ['reads', 'library.', 'Riya', 'books', 'in', 'the'],
      correctSentence: 'Riya reads books in the library.',
    },
    {
      type: 'complete',
      prompt: 'Choose the Present Tense form:',
      tenseHint: 'Present Tense',
      sentence: 'Water ___ at 100 degrees Celsius.',
      options: ['boil', 'boils', 'boiled', 'boiling'],
      answer: 'boils',
    },
    {
      type: 'correct_check',
      prompt: 'Is this sentence CORRECT or INCORRECT?',
      tenseHint: 'Past Tense Check',
      statement: 'Did you went to the science fair yesterday?',
      options: ['Correct', 'Incorrect'],
      answer: 'Incorrect',
      reason: 'After "Did", always use base verb "go", so "Did you go..." is correct.',
    },
  ],
  '6-8': [
    {
      type: 'scramble',
      prompt: 'Build the complete sentence from these word tiles:',
      tenseHint: 'Past Continuous',
      words: ['experiment', 'Students', 'working', 'were', 'science', 'on', 'their'],
      correctSentence: 'Students were working on their science experiment',
    },
    {
      type: 'complete',
      prompt: 'Complete using Present Perfect Tense:',
      tenseHint: 'Present Perfect',
      sentence: 'They ___ already submitted their science project.',
      options: ['has', 'have', 'had', 'were'],
      answer: 'have',
    },
    {
      type: 'correct_check',
      prompt: 'Is this sentence CORRECT or INCORRECT?',
      tenseHint: 'Subject-Verb Agreement',
      statement: 'Each of the participants were awarded a certificate.',
      options: ['Correct', 'Incorrect'],
      answer: 'Incorrect',
      reason: '"Each" is singular and requires "was awarded", not "were".',
    },
  ],
  '9-10': [
    {
      type: 'scramble',
      prompt: 'Arrange to form a grammatically sound sentence:',
      tenseHint: 'Conditional Tense',
      words: ['hard,', 'If', 'study', 'you', 'will', 'succeed.', 'you'],
      correctSentence: 'If you study hard, you will succeed.',
    },
    {
      type: 'complete',
      prompt: 'Choose the correct Past Perfect form:',
      tenseHint: 'Past Perfect',
      sentence: 'She ___ completed the entire syllabus before the mock exam began.',
      options: ['has', 'have', 'had', 'was'],
      answer: 'had',
    },
    {
      type: 'correct_check',
      prompt: 'Is this sentence CORRECT or INCORRECT?',
      tenseHint: 'Parallelism Check',
      statement: 'The committee reviewed the proposal thoroughly before voting.',
      options: ['Correct', 'Incorrect'],
      answer: 'Correct',
      reason: 'Proper subject, verb tense, and modifier clarity.',
    },
  ],
};

export function getEnglishArenaChallenges(classBand) {
  const list = ENGLISH_ARENA_BANK[classBand] || ENGLISH_ARENA_BANK['3-5'];
  return shuffleArray(list);
}

// ─── Fraction Match Game Rounds ──────────────────────────────────────────────
export function generateFractionMatchRound(classBand) {
  const easyPairs = [
    { id: 'f1', left: '1/2', right: '0.5 (Half)' },
    { id: 'f2', left: '1/4', right: '0.25 (Quarter)' },
    { id: 'f3', left: '3/4', right: '0.75' },
    { id: 'f4', left: '2/4', right: '1/2 (Equivalent)' },
  ];
  const advPairs = [
    { id: 'f1', left: '3/5', right: '60% (0.6)' },
    { id: 'f2', left: '1/8', right: '12.5% (0.125)' },
    { id: 'f3', left: '4/10', right: '2/5 (0.4)' },
    { id: 'f4', left: '7/20', right: '35% (0.35)' },
  ];
  const chosen = classBand === '3-5' ? easyPairs : advPairs;
  return {
    pairs: chosen,
    rightShuffled: shuffleArray(chosen.map((p) => ({ id: p.id, label: p.right }))),
  };
}

// ─── Hindi Games (शब्द बनाओ व विलोम जोड़ी) ─────────────────────────────────
export function getHindiGameData(classBand = '3-5') {
  const isPrimary = classBand === '3-5';
  return {
    wordBuilder: shuffleArray(
      isPrimary
        ? [
            { syllables: ['कि', 'ता', 'ब'], correct: 'किताब', meaning: 'Book' },
            { syllables: ['ब', 'गी', 'चा'], correct: 'बगीचा', meaning: 'Garden' },
            { syllables: ['वि', 'द्या', 'ल', 'य'], correct: 'विद्यालय', meaning: 'School' },
            { syllables: ['स', 'मा', 'चा', 'र'], correct: 'समाचार', meaning: 'News' },
          ]
        : [
            { syllables: ['प', 'र्या', 'व', 'र', 'ण'], correct: 'पर्यावरण', meaning: 'Environment' },
            { syllables: ['पु', 'स्त', 'का', 'ल', 'य'], correct: 'पुस्तकालय', meaning: 'Library' },
            { syllables: ['अ', 'नु', 'शा', 'स', 'न'], correct: 'अनुशासन', meaning: 'Discipline' },
            { syllables: ['वि', 'ज्ञा', 'न', 'क'], correct: 'विज्ञानक', meaning: 'Scientific' },
          ]
    ),
    antonymPairs: isPrimary
      ? [
          { id: 'h1', left: 'सुबह', right: 'शाम' },
          { id: 'h2', left: 'दिन', right: 'रात' },
          { id: 'h3', left: 'अच्छा', right: 'बुरा' },
          { id: 'h4', left: 'मित्र', right: 'शत्रु' },
        ]
      : [
          { id: 'h1', left: 'सच्चा', right: 'झूठा' },
          { id: 'h2', left: 'प्रकाश', right: 'अंधकार' },
          { id: 'h3', left: 'वीर', right: 'कायर' },
          { id: 'h4', left: 'उत्थान', right: 'पतन' },
        ],
  };
}

// ─── Science Match-Up & Space Explorer ───────────────────────────────────────
export function getScienceMatchRound(classBand) {
  const items =
    classBand === '3-5'
      ? [
          { id: 's1', left: 'Heart', right: 'Pumps blood' },
          { id: 's2', left: 'Roots', right: 'Absorb water' },
          { id: 's3', left: 'Mars', right: 'The Red Planet' },
          { id: 's4', left: 'Lungs', right: 'Help breathe air' },
        ]
      : [
          { id: 's1', left: 'Mitochondria', right: 'Powerhouse of cell' },
          { id: 's2', left: 'Ammeter', right: 'Measures current' },
          { id: 's3', left: 'Acid + Blue Litmus', right: 'Turns Red' },
          { id: 's4', left: 'Newton (N)', right: 'SI Unit of Force' },
        ];
  return {
    pairs: items,
    rightShuffled: shuffleArray(items.map((p) => ({ id: p.id, label: p.right }))),
  };
}

// ─── Computer Code Detective & Cyber Safety ──────────────────────────────────
export function getComputerGameQuestions() {
  return [
    {
      q: 'What does HTML tag <h1>Hello ACE</h1> display?',
      options: ['A small footnote', 'Main Large Heading "Hello ACE"', 'A link to ACE', 'An empty box'],
      answer: 'Main Large Heading "Hello ACE"',
      exp: '<h1> renders the primary top-level heading in HTML.',
    },
    {
      q: 'Which practice keeps your student account cyber-safe?',
      options: ['Sharing OTP with friends', 'Using a strong private password & never sharing OTPs', 'Writing password on public desks', 'Clicking unknown links'],
      answer: 'Using a strong private password & never sharing OTPs',
      exp: 'Never share OTPs or passwords with anyone.',
    },
    {
      q: 'What will Python print for: x = 4; y = 3; print(x * y + 2)?',
      options: ['9', '14', '20', '432'],
      answer: '14',
      exp: 'Multiplication runs before addition: 4 * 3 = 12, 12 + 2 = 14.',
    },
  ];
}

