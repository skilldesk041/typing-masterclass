// Z Typers Design System & Comprehensive Typing Paragraph Library
export const theme = {
    colors: {
        bg: {
            primary: '#0a0e1a',
            secondary: '#111827',
            card: 'rgba(17, 24, 39, 0.8)',
            glass: 'rgba(255, 255, 255, 0.05)',
            glassBorder: 'rgba(255, 255, 255, 0.1)',
            hover: 'rgba(255, 255, 255, 0.08)',
        },
        accent: {
            primary: '#00d4ff',
            secondary: '#7c3aed',
            gradient: 'linear-gradient(135deg, #00d4ff 0%, #7c3aed 100%)',
            gradientHover: 'linear-gradient(135deg, #00b8e6 0%, #6d28d9 100%)',
            success: '#10b981',
            warning: '#f59e0b',
            danger: '#ef4444',
            info: '#3b82f6',
        },
        text: {
            primary: '#f9fafb',
            secondary: '#9ca3af',
            muted: '#6b7280',
            accent: '#00d4ff',
        },
        typing: {
            correct: '#10b981',
            incorrect: '#ef4444',
            current: '#00d4ff',
            pending: '#4b5563',
            cursor: '#00d4ff',
        },
        rank: {
            gold: '#fbbf24',
            silver: '#94a3b8',
            bronze: '#d97706',
        },
    },
    fonts: {
        primary: "'Inter', sans-serif",
        mono: "'JetBrains Mono', monospace",
        display: "'Outfit', sans-serif",
    },
    radius: {
        sm: '8px',
        md: '12px',
        lg: '16px',
        xl: '24px',
        full: '9999px',
    },
    shadow: {
        sm: '0 2px 8px rgba(0, 0, 0, 0.3)',
        md: '0 4px 16px rgba(0, 0, 0, 0.4)',
        lg: '0 8px 32px rgba(0, 0, 0, 0.5)',
        glow: '0 0 20px rgba(0, 212, 255, 0.3)',
        glowPurple: '0 0 20px rgba(124, 58, 237, 0.3)',
    },
};

export const PARAGRAPH_CATEGORIES = [
    { id: 'all', label: 'All Topics' },
    { id: 'tech', label: 'Tech & AI' },
    { id: 'exams', label: 'Govt & Exam Typing (SSC / CPCT)' },
    { id: 'motivation', label: 'Motivation & Productivity' },
    { id: 'science', label: 'Science & Nature' },
    { id: 'stories', label: 'Stories & Culture' },
    { id: 'business', label: 'Business & Economy' },
    { id: 'drills', label: 'Speed Drills, Numbers & Symbols' },
];

export const PARAGRAPH_LENGTHS = [
    { id: 'any', label: 'Any Length', minWords: 0, maxWords: 9999 },
    { id: 'short', label: 'Short (~30-45w)', minWords: 15, maxWords: 50 },
    { id: 'medium', label: 'Medium (~60-90w)', minWords: 51, maxWords: 100 },
    { id: 'long', label: 'Long (~120-160w)', minWords: 101, maxWords: 180 },
    { id: 'marathon', label: 'Marathon (200w+)', minWords: 181, maxWords: 9999 },
];

// Helper to count words
export const countWords = (str) => {
    if (!str) return 0;
    return str.trim().split(/\s+/).filter(Boolean).length;
};

// ════════════════════ MASTER STRUCTURED PARAGRAPH POOL ════════════════════
export const PARAGRAPH_LIBRARY = [
    // ── EASY SHORT ──
    {
        id: 'es_1',
        text: "The sun is shining bright today. The sky is blue and clear. Birds are singing happily in the tall green trees. It is a wonderful day to go outside.",
        difficulty: 'easy',
        category: 'science',
    },
    {
        id: 'es_2',
        text: "I love to read story books in my free time. Reading helps me learn new words and think clearly. My favorite book is about space exploration and astronauts.",
        difficulty: 'easy',
        category: 'stories',
    },
    {
        id: 'es_3',
        text: "Computers are used in schools, banks, and offices. They help us complete our work faster. We can write documents, draw colorful art, and send instant messages.",
        difficulty: 'easy',
        category: 'tech',
    },
    {
        id: 'es_4',
        text: "Believe in yourself and your abilities. Every small effort you make today builds a brighter future tomorrow. Keep practicing and never give up on your goals.",
        difficulty: 'easy',
        category: 'motivation',
    },
    {
        id: 'es_5',
        text: "A cup of warm milk and fresh fruits every morning keeps your body energetic. Good nutrition and sound sleep are the two best medicines for a healthy mind.",
        difficulty: 'easy',
        category: 'science',
    },
    {
        id: 'es_6',
        text: "Fast typists keep their eyes on the screen and their fingers on the home row keys: A, S, D, F, J, K, L, and semicolon. Rhythm and accuracy build true speed.",
        difficulty: 'easy',
        category: 'drills',
    },

    // ── EASY MEDIUM ──
    {
        id: 'em_1',
        text: "My family lives in a peaceful town near the river. We have a small garden filled with colorful roses, sunflowers, and jasmine. Every morning, I water the plants and listen to the sweet chirping of birds. Living close to nature brings quiet joy and calmness to everyone.",
        difficulty: 'easy',
        category: 'stories',
    },
    {
        id: 'em_2',
        text: "Trees are the true lungs of our planet. They absorb carbon dioxide from the air and give us clean oxygen to breathe. They also provide shade on hot summer afternoons and sweet fruits for birds and animals. Planting more green trees is our duty to protect mother earth.",
        difficulty: 'easy',
        category: 'science',
    },
    {
        id: 'em_3',
        text: "Smartphones have changed the way we communicate with friends and family across the globe. With a simple tap on the screen, we can make high definition video calls, share pictures, and search for information instantly. Technology has truly made the world feel like a single neighborhood.",
        difficulty: 'easy',
        category: 'tech',
    },
    {
        id: 'em_4',
        text: "Practice makes a person perfect. When you type every single day for just fifteen minutes, your fingers automatically learn where every letter is located on the keyboard. Focus first on typing with zero mistakes, and you will notice that your words per minute speed will naturally double.",
        difficulty: 'easy',
        category: 'drills',
    },
    {
        id: 'em_5',
        text: "India celebrates many colorful festivals with enthusiasm and warmth. Diwali brings shining oil lamps and sweets, Holi brings vibrant colors and joy, while Eid and Christmas bring sharing and unity. These festivals remind us that love, brotherhood, and harmony are the greatest treasures of human life.",
        difficulty: 'easy',
        category: 'stories',
    },

    // ── EASY LONG ──
    {
        id: 'el_1',
        text: "The sun rises every morning in the eastern sky and brings a brand new day full of fresh opportunities. The golden rays light up the fields where farmers work hard to grow crops for everyone. Children wake up early, brush their teeth, eat a healthy breakfast, and pack their school bags with excitement. In the classroom, they learn mathematics, science, literature, and art with their teachers. During recess, they share lunch boxes and play games in the playground. Learning to read and write with speed gives students confidence to express their thoughts clearly. When evening comes, families sit together, share stories about their day, and enjoy a warm dinner. Life is a beautiful journey when we cultivate kindness, help those in need, and work sincerely toward our dreams.",
        difficulty: 'easy',
        category: 'stories',
    },
    {
        id: 'el_2',
        text: "Clean water is one of the most precious gifts of nature. Every living creature on this planet, from the smallest ant to the largest blue whale, needs fresh water to survive and thrive. Rivers, lakes, and underground wells provide the water we drink, cook with, and use for farming. Unfortunately, pollution and wastage threaten our water resources. Turning off running taps, fixing leaky pipes, and harvesting rainwater during the monsoon are simple steps that every household can adopt. When we protect our rivers and keep our water bodies clean, we protect our own health and safeguard the future of coming generations.",
        difficulty: 'easy',
        category: 'science',
    },

    // ── MEDIUM SHORT ──
    {
        id: 'ms_1',
        text: "The quick brown fox jumps over the lazy dog. This famous sentence contains every letter in the English alphabet, making it the perfect benchmark for testing typing speed, keyboard switches, and finger coordination.",
        difficulty: 'medium',
        category: 'drills',
    },
    {
        id: 'ms_2',
        text: "Success is not an accident. It is hard work, perseverance, continuous learning, sacrifice, and most of all, love of what you are doing or learning to do. Great achievements take time and dedication.",
        difficulty: 'medium',
        category: 'motivation',
    },
    {
        id: 'ms_3',
        text: "Cloud computing allows companies to store data and run applications on remote servers instead of local hard drives. This flexibility lowers infrastructure costs and allows teams to collaborate seamlessly from any location worldwide.",
        difficulty: 'medium',
        category: 'tech',
    },
    {
        id: 'ms_4',
        text: "Compound interest is the eighth wonder of the world. He who understands it, earns it; he who does not, pays it. Small disciplined investments made early in life create remarkable financial independence over decades.",
        difficulty: 'medium',
        category: 'business',
    },
    {
        id: 'ms_5',
        text: "The human eye can distinguish approximately ten million different colors. Working in harmony with the brain's visual cortex, vision processes light waves into vivid three-dimensional images with breathtaking clarity and depth.",
        difficulty: 'medium',
        category: 'science',
    },

    // ── MEDIUM MEDIUM ──
    {
        id: 'mm_1',
        text: "Software programming is fundamentally the art of translating human logic into structured instructions that computers can execute. Every modern digital application, from mobile games to banking portals, is built upon clean algorithms and data structures. Becoming a skilled developer requires patience, analytical curiosity, and the resilience to debug complex problems step by step.",
        difficulty: 'medium',
        category: 'tech',
    },
    {
        id: 'mm_2',
        text: "Digital transformation is reshaping global commerce at an unprecedented pace. Traditional retail businesses are integrating online storefronts, automated payment gateways, and real-time inventory tracking to meet the expectations of modern consumers. Organizations that embrace continuous innovation remain resilient against market disruptions.",
        difficulty: 'medium',
        category: 'business',
    },
    {
        id: 'mm_3',
        text: "The human brain contains approximately eighty-six billion neurons interconnected by trillions of synaptic pathways. Neuroscientists have discovered that the brain possesses remarkable neuroplasticity, meaning it can continuously adapt, reorganize its neural circuits, and master new cognitive skills at any age through dedicated practice.",
        difficulty: 'medium',
        category: 'science',
    },
    {
        id: 'mm_4',
        text: "Discipline is the bridge between goals and accomplishment. Motivation may spark your desire to begin a new endeavor, but only consistent daily habit will carry you across the finish line. When you practice typing with deliberate focus on accuracy, your speed will naturally accelerate without extra strain.",
        difficulty: 'medium',
        category: 'motivation',
    },
    {
        id: 'mm_5',
        text: "Renewable energy technologies like solar photovoltaics and offshore wind turbines are rapidly declining in cost while expanding in efficiency. Countries around the globe are investing heavily in clean energy grids to reduce carbon emissions, combat global warming, and secure sustainable power for future generations.",
        difficulty: 'medium',
        category: 'science',
    },
    {
        id: 'mm_6',
        text: "Typing drill #2026: Include numbers and punctuation marks! Price: $49.99/unit; Discount: 15% off; Order ID #Z-98765. Ensure you reach 100% precision when alternating between shift keys, numbers, and capital letters without pausing.",
        difficulty: 'medium',
        category: 'drills',
    },

    // ── MEDIUM LONG ──
    {
        id: 'ml_1',
        text: "The revolution in digital technology has fundamentally transformed how human beings communicate, create value, and acquire knowledge. Only a few decades ago, computers were massive mainframes reserved strictly for specialized research laboratories and large enterprises. Today, high-performance smartphones fit inside our pockets, carrying computational power millions of times greater than the systems that guided the Apollo lunar missions. Cloud platforms and high-speed fiber internet connect billions of individuals across continents in real time, making global collaboration effortless. However, this hyper-connected era also presents new responsibilities, including data privacy preservation, cybersecurity vigilance, and managing information overload. Mastering touch typing empowers digital professionals to express complex ideas at the speed of thought.",
        difficulty: 'medium',
        category: 'tech',
    },
    {
        id: 'ml_2',
        text: "Leadership is not about holding a title or exercising authority over others; it is about inspiring trust, fostering collaboration, and empowering team members to achieve their highest potential. Exceptional leaders listen with empathy, communicate their vision with crystal clarity, and maintain steady composure during challenging crises. They view mistakes as valuable opportunities for growth and encourage calculated risk-taking. In today's dynamic global marketplace, the most successful organizations are those that cultivate an inclusive culture where diverse perspectives are celebrated, continuous learning is rewarded, and ethical integrity remains non-negotiable.",
        difficulty: 'medium',
        category: 'business',
    },

    // ── HARD SHORT ──
    {
        id: 'hs_1',
        text: "Quantum superposition enables qubits to embody simultaneous linear combinations of orthogonal basis states |0⟩ and |1⟩, facilitating exponential computational parallelism across non-deterministic algorithmic spaces.",
        difficulty: 'hard',
        category: 'tech',
    },
    {
        id: 'hs_2',
        text: "The philosophical dichotomy between deterministic materialism and phenomenological existentialism hinges on whether human agency constitutes an authentic metaphysical reality or merely an epiphenomenal illusion.",
        difficulty: 'hard',
        category: 'motivation',
    },
    {
        id: 'hs_3',
        text: "Asymmetrical cryptographic protocols depend upon computationally intractable mathematical conjectures, predominantly modular exponentiation over finite Galois fields and discrete elliptic curve logarithms.",
        difficulty: 'hard',
        category: 'drills',
    },
    {
        id: 'hs_4',
        text: "Macroeconomic equilibrium analysis necessitates simultaneous evaluation of aggregate supply inelasticity, liquidity preference shifts, and sovereign yield curve inversions during inflationary tightening cycles.",
        difficulty: 'hard',
        category: 'business',
    },

    // ── HARD MEDIUM ──
    {
        id: 'hm_1',
        text: "Artificial intelligence models powered by transformer architectures rely on multi-head self-attention mechanisms to compute contextual vector embeddings across extensive sequence lengths. By optimizing multi-dimensional loss landscapes using stochastic gradient descent, deep neural networks discover subtle semantic relationships, synthesize natural language dialogues, and perform complex multimodal reasoning tasks.",
        difficulty: 'hard',
        category: 'tech',
    },
    {
        id: 'hm_2',
        text: "Epigenetic modifications, including cytosine methylation and post-translational histone acetylation, orchestrate spatial gene expression without altering underlying nucleotide sequences. Environmental stressors, biochemical signals, and metabolic factors modulate chromatin accessibility, thereby regulating cellular differentiation and transgenerational phenotypic plasticity.",
        difficulty: 'hard',
        category: 'science',
    },
    {
        id: 'hm_3',
        text: "Decentralized consensus mechanisms in distributed ledger protocols leverage cryptographic proof algorithms to eliminate single points of failure across Byzantine fault-tolerant networks. By enforcing deterministic state transitions across heterogeneous peer nodes, immutable smart contracts facilitate trustless decentralized financial ecosystems.",
        difficulty: 'hard',
        category: 'tech',
    },
    {
        id: 'hm_4',
        text: "High-precision typing challenge: Syntax = function calculateROI(cost: number = 10500, rev: number = 18950): { net: number, margin: string } => { const net = rev - cost; return { net, margin: `${((net / rev) * 100).toFixed(2)}%` }; }; Verify every brace and symbol!",
        difficulty: 'hard',
        category: 'drills',
    },

    // ── HARD LONG & MARATHON ──
    {
        id: 'hl_1',
        text: "The philosophical implications of artificial general intelligence extend profoundly into existential metaphysics, cognitive ethics, and the ontological definition of conscious experience. As generative neural architectures achieve superhuman benchmarks in semantic synthesis, symbolic mathematical deduction, and automated code generation, the demarcation between computational mimicry and genuine understanding becomes increasingly subtle. John Searle's seminal Chinese Room thought experiment established that syntactic manipulation of symbolic tokens does not inherently substantiate semantic comprehension. Contemporary researchers in neurophilosophy argue that authentic consciousness necessitates embodied sensory grounding, active biological homeostasis, and subjective qualia. As sovereign nation-states and multinational technological conglomerates deploy autonomous decision engines across judicial sentencing, algorithmic high-frequency trading, and automated surgical diagnostics, the urgency for explainable artificial intelligence frameworks, algorithmic bias mitigation, and robust ethical alignment mechanisms has become paramount for safeguarding civilization's collective trajectory.",
        difficulty: 'hard',
        category: 'tech',
    },
    {
        id: 'hl_2',
        text: "Quantum electrodynamics and general relativity represent the two foundational pillars of twentieth-century theoretical physics, yet reconciling their incompatible geometric and probabilistic formalisms remains the preeminent frontier in quantum gravity. General relativity conceptualizes gravitation not as a conventional Newtonian force, but as the intrinsic curvature of four-dimensional Riemannian spacetime caused by the uneven distribution of mass-energy tensors. In stark contrast, quantum field theory models fundamental subatomic interactions through non-commutative operator fields and gauge boson exchanges within quantized probability amplitudes. String theory and loop quantum gravity offer mathematically rigorous frameworks seeking to resolve spacetime singularities, explain black hole thermodynamics, and unify the electroweak, strong nuclear, and gravitational forces into a coherent, comprehensive theory of everything.",
        difficulty: 'hard',
        category: 'science',
    },

    // ── PRO CODE & DRILLS ──
    {
        id: 'pro_1',
        text: "const asyncFetchLeaderboard = async (eventId = 'EVT-2026', limit = 50): Promise<Array<{ rank: number; wpm: number; accuracy: number; }>> => { const res = await fetch(`https://api.ztypers.com/v2/events/${eventId}/live?limit=${limit}`, { headers: { 'Authorization': 'Bearer 0x9A7B3C1', 'Content-Type': 'application/json' } }); if (!res.ok) throw new Error(`HTTP_${res.status}: Request failed!`); return await res.json(); };",
        difficulty: 'hard',
        category: 'drills',
    },
    {
        id: 'pro_2',
        text: "Speed drill test (symbols & numbers): Total Assets: ₹1,50,000.00; Net Margin = +28.75%; Equation: f(x, y) = (x^2 + y^2) / sqrt(2*PI); Coordinates: [28.6139° N, 77.2090° E]; Password Token: #Z-Typers@2026! Speed + Accuracy = Championship Victory.",
        difficulty: 'hard',
        category: 'drills',
    },
    // ── EASY EXTRA (Warmup, Daily Life, Basic Exams) ──
    {
        id: 'ex_e1',
        text: "Good habits make every day smooth and calm. Wake up early, drink a glass of clean water, and stretch your arms for five minutes. A quiet morning helps your mind stay sharp and ready for work and study.",
        difficulty: 'easy',
        category: 'motivation',
    },
    {
        id: 'ex_e2',
        text: "A clean desk helps you focus better when you type. Place your keyboard straight in front of you and keep your wrists flat. Sit tall with both feet on the floor so your shoulders stay relaxed.",
        difficulty: 'easy',
        category: 'motivation',
    },
    {
        id: 'ex_e3',
        text: "Books open doors to new ideas and places. Even twenty minutes of reading each night builds strong words and better focus. Start with a topic you enjoy and read a few pages every single day.",
        difficulty: 'easy',
        category: 'stories',
    },
    {
        id: 'ex_e4',
        text: "Computers store files inside folders so you can find them quickly. Always save your work before closing a program. Keep a simple backup copy of your important notes on a cloud drive or USB stick.",
        difficulty: 'easy',
        category: 'tech',
    },
    {
        id: 'ex_e5',
        text: "The local train station gets busy early in the morning. Students, office workers, and traders wait on the platform with bags in hand. When the bell rings, the train pulls in right on time.",
        difficulty: 'easy',
        category: 'stories',
    },
    {
        id: 'ex_e6',
        text: "Plants need sunlight, water, and healthy soil to grow strong. Green leaves take in air and sunlight to make food for the whole plant. Watering pots in the cool morning keeps roots fresh all day.",
        difficulty: 'easy',
        category: 'science',
    },
    {
        id: 'ex_e7',
        text: "Saving a small part of your income each month builds safety over time. Write down what you spend in a notebook so you can see where your money goes. Simple plans lead to strong results.",
        difficulty: 'easy',
        category: 'business',
    },
    {
        id: 'ex_e8',
        text: "Notice No. 14/2026: All students must bring their admit card and a valid photo ID to the exam hall thirty minutes before the test begins. Mobile phones and smart watches are not allowed inside the room.",
        difficulty: 'easy',
        category: 'exams',
    },
    {
        id: 'ex_e9',
        text: "Order summary: 2 notebooks at 45 each, 3 pens at 15 each, and 1 ruler at 20. Total bill equals 155 rupees. Check the date, time, and receipt number before leaving the shop counter.",
        difficulty: 'easy',
        category: 'drills',
    },
    {
        id: 'ex_e10',
        text: "The village market opens every Sunday near the old banyan tree. Farmers bring fresh greens, tomatoes, onions, and bright yellow lemons. Neighbors greet each other warmly while carrying cloth bags back home.",
        difficulty: 'easy',
        category: 'stories',
    },
    {
        id: 'ex_e11',
        text: "Keep your eyes on the screen instead of looking down at the keys. At first you may type slowly, but your fingers will learn every spot soon. Steady practice for ten minutes daily brings real speed.",
        difficulty: 'easy',
        category: 'motivation',
    },
    {
        id: 'ex_e12',
        text: "Cloud email lets you read messages from any phone or laptop. Never share your password or one-time code with a stranger. Strong passwords use letters, numbers, and at least one symbol.",
        difficulty: 'easy',
        category: 'tech',
    },
    // ── MEDIUM EXTRA (SSC/CPCT Exam, Tech, Business, Science, Marathon) ──
    {
        id: 'ex_m1',
        text: "Public administration relies on accurate documentation, timely communication, and clear record keeping across every department. Clerks and data entry operators play a vital role by converting handwritten applications, official notices, and financial registers into reliable digital archives. When records are typed with high accuracy and consistent formatting, citizens receive faster services and audits become transparent. Regular skill assessments encourage staff to maintain steady typing rhythm without sacrificing attention to spelling, punctuation, or numerical precision.",
        difficulty: 'medium',
        category: 'exams',
    },
    {
        id: 'ex_m2',
        text: "Digital payment networks have transformed everyday commerce in both metropolitan cities and small rural towns across India. Shopkeepers who once depended solely on cash can now accept instant transfers using a printed QR code displayed beside the register. This shift reduces the risk of carrying loose change, creates a verifiable transaction trail, and helps small business owners qualify for formal credit. Continued growth depends on reliable mobile connectivity, customer awareness, and strong cybersecurity safeguards against phishing attempts.",
        difficulty: 'medium',
        category: 'business',
    },
    {
        id: 'ex_m3',
        text: "Software reliability begins long before an application reaches users. Developers write automated tests to verify individual functions, review pull requests with teammates, and monitor server logs after each deployment. Clear error messages save hours of debugging because they point engineers directly to the failing component. Teams that value documentation, predictable release cycles, and measurable performance budgets ship faster over the long run than groups that rush features into production without verification.",
        difficulty: 'medium',
        category: 'tech',
    },
    {
        id: 'ex_m4',
        text: "Solar microgrids are bringing dependable electricity to remote villages where extending traditional power lines is expensive and slow. Panels mounted on rooftops charge battery banks during daylight hours, powering classroom lights, water pumps, and small workshops long after sunset. Local technicians receive hands-on training to inspect wiring, clean dust from panels, and replace worn connectors. Clean decentralized energy strengthens local independence while lowering carbon emissions and monthly fuel expenses.",
        difficulty: 'medium',
        category: 'science',
    },
    {
        id: 'ex_m5',
        text: "Consistent effort outperforms sudden bursts of motivation in almost every demanding skill. Musicians practice scales every morning, athletes follow measured conditioning plans, and top typists drill accuracy before chasing peak speed. Mistakes break rhythm far more than a slightly slower pace, so slowing down by five words per minute to stay above ninety-eight percent accuracy actually increases net score. Track your progress weekly rather than comparing today with someone who has practiced for years.",
        difficulty: 'medium',
        category: 'motivation',
    },
    {
        id: 'ex_m6',
        text: "The Department of Personnel has announced the revised schedule for the upcoming typing proficiency examination. Candidates appearing for the morning shift must report at 08:30 AM, while afternoon batch candidates must arrive by 01:15 PM sharp. Verification of original certificates, roll numbers, and thumb impressions will take place at Gate No. 2 prior to seating. During the ten-minute skill test, candidates are expected to reproduce the printed passage accurately, paying close attention to paragraph breaks, commas, hyphens, and capitalization. Any form of misconduct or unauthorized electronic gadget inside the laboratory will lead to immediate disqualification.",
        difficulty: 'medium',
        category: 'exams',
    },
    {
        id: 'ex_m7',
        text: "Quarterly review notes (Q3-2026): Revenue grew 18.4% year-over-year, rising from Rs. 42,50,000 to Rs. 50,32,000. Customer retention reached 94.2%, while average support response time dropped from 6.5 hours to 2.1 hours. Action items: (1) finalize vendor contracts by 15/11/2026, (2) audit invoice IDs #INV-1042 through #INV-1189, and (3) share updated targets with regional leads before Friday 05:00 PM.",
        difficulty: 'medium',
        category: 'drills',
    },
    {
        id: 'ex_m8',
        text: "Along the coastal highways of southern India, small family bakeries wake well before sunrise. The warm scent of cardamom buns, crisp rusks, and freshly brewed filter coffee drifts into quiet lanes while fishing boats return along the horizon. Customers stop by for breakfast wrapped in brown paper, exchanging news about the weather and upcoming festivals. Traditions like these persist because they combine simple ingredients, honest craft, and genuine warmth shared across generations.",
        difficulty: 'medium',
        category: 'stories',
    },
    {
        id: 'ex_m9',
        text: "Effective project planning breaks a large goal into concrete milestones with clear owners and realistic deadlines. Instead of keeping requirements scattered across chat threads, strong teams maintain a single written brief describing scope, priorities, and acceptance criteria. Short weekly check-ins surface blockers early, allowing adjustments before small delays compound across departments. When everyone understands what success looks like, decisions happen faster and unnecessary rework drops sharply.",
        difficulty: 'medium',
        category: 'business',
    },
    {
        id: 'ex_m10',
        text: "In a quiet university laboratory, researchers test how temperature shifts affect seed germination across twelve native grain varieties. Each tray receives measured moisture, identical soil depth, and scheduled light exposure controlled by digital timers. Students record sprout heights every forty-eight hours in structured spreadsheets so trends can be compared objectively. Careful observation and patient record keeping remain the true backbone of scientific discovery.",
        difficulty: 'medium',
        category: 'science',
    },
    {
        id: 'ex_m11',
        text: "Keyboard mastery requires training finger independence so every digit returns effortlessly to the home row after each strike. Start with deliberate, unhurried repetitions of high-frequency letter combinations and common prefixes such as tion, ment, ing, and ence. Over time, muscle memory takes over whole words instead of individual characters, freeing your eyes to read ahead smoothly. Reading two words ahead of your cursor creates natural flow, prevents hesitation between lines, and stabilizes speed even during demanding ten-minute championship rounds where fatigue normally lowers accuracy and increases careless typos.",
        difficulty: 'medium',
        category: 'motivation',
    },
    {
        id: 'ex_m12',
        text: "Ref: SSC-CHSL/2026/TECH-09 — Keyboard Test Instructions: Total duration is 15 minutes (900 seconds). Minimum qualifying speed for English typing is 35 words per minute, calculated as five keystrokes per word. Partial errors, omitted words, extra spaces, and incorrect punctuation marks carry penalty deductions under official evaluation rules. Candidates should confirm keyboard layout settings during the mock trial period before the final countdown begins.",
        difficulty: 'medium',
        category: 'exams',
    },
    // ── HARD EXTRA (Marathon, Legal/Govt, Technical, Drills, Championship) ──
    {
        id: 'ex_h1',
        text: "Constitutional governance demands a continuous equilibrium between legislative responsiveness, executive accountability, and independent judicial oversight. When public institutions publish transparent budgets, enforce statutory timelines, and protect citizen grievance mechanisms, institutional trust deepens across diverse socioeconomic groups. Conversely, procedural opacity and inconsistent enforcement erode administrative legitimacy, forcing courts to absorb disputes better resolved through predictable policy frameworks. Sustained reform therefore hinges not merely on drafting ambitious statutes, but on modernizing record-keeping infrastructure, cultivating impartial civil services, and guaranteeing equitable access to verifiable public data across urban municipalities and rural panchayats alike.",
        difficulty: 'hard',
        category: 'exams',
    },
    {
        id: 'ex_h2',
        text: "Modern distributed databases balance competing guarantees summarized by consistency, availability, and partition tolerance whenever network links fail between geographically separated replicas. Engineers configure consensus protocols such as Raft or Paxos to elect authoritative leaders, serialize write operations through replicated commit logs, and verify quorum acknowledgments before confirming transactions to clients. Under heavy concurrent load, tail latency often rises due to lock contention, garbage collection pauses, or uneven shard distribution. Observability stacks combining structured logs, high-cardinality metrics, and distributed traces enable operators to diagnose cascading bottlenecks quickly and restore predictable throughput without corrupting committed state.",
        difficulty: 'hard',
        category: 'tech',
    },
    {
        id: 'ex_h3',
        text: "Enterprise capital allocation requires distinguishing genuinely compounding investments from transient growth illusions driven by unsustainable subsidies. Chief financial officers scrutinize cohort retention curves, gross margin trajectories, working capital cycles, and customer acquisition payback periods before authorizing multi-year expansion budgets. During periods of elevated interest rates, balance-sheet resilience and disciplined free cash flow generation command a substantial valuation premium over speculative revenue expansion. Organizations that institutionalize rigorous scenario modeling—stress-testing supply chain disruptions, currency volatility, and regulatory shifts—navigate macroeconomic downturns decisively while competitors struggle to preserve liquidity.",
        difficulty: 'hard',
        category: 'business',
    },
    {
        id: 'ex_h4',
        text: "Climate attribution science combines paleoclimate proxies, satellite radiometry, and coupled ocean-atmosphere simulations to quantify how anthropogenic greenhouse gases reshape regional weather extremes. As atmospheric moisture capacity climbs roughly seven percent per degree Celsius of warming, convective storms deliver sharper rainfall bursts interspersed with prolonged hydrological droughts. Urban planners respond by expanding permeable pavements, restoring coastal wetlands, enforcing heat-resilient building codes, and deploying real-time early-warning telemetry. Translating probabilistic climate projections into durable civic infrastructure represents one of the most intricate engineering and policy challenges of the twenty-first century.",
        difficulty: 'hard',
        category: 'science',
    },
    {
        id: 'ex_h5',
        text: "API Payload Audit [v2.4.1] — GET /api/v1/competitions/{id}/results?limit=50&sort=score_desc -> HTTP 200 OK (48ms). Checksum SHA-256: 9f86d081884c7d659a2feaa0c55ad015; Thresholds: wpm >= 65.0, accuracy >= 96.5%, errors <= 4; Formula: score = Math.round(wpm * (accuracy / 100) * 10); Webhook: https://events.ztypers.in/hooks/rzp_live_2026! Verify TLS 1.3 certificate expiry (2027-06-30) before deploying release tag #v2.4.1-rc3.",
        difficulty: 'hard',
        category: 'drills',
    },
    {
        id: 'ex_h6',
        text: "Circular No. FIN/AUD/2026-27/418 dated 22nd December, 2026: Pursuant to the Comptroller's audit observations regarding decentralized procurement across zonal offices, all Drawing and Disbursing Officers are hereby directed to reconcile pending advances exceeding Rs. 2,50,000/- on or before 31st January, 2027. Consolidated expenditure statements, accompanied by GST-compliant invoices, utilization certificates, and bank reconciliation sheets, must be uploaded exclusively to the centralized portal in PDF/A format. Non-compliance shall attract immediate suspension of discretionary sanction limits until outstanding objections are formally cleared by the Internal Audit Wing.",
        difficulty: 'hard',
        category: 'exams',
    },
    {
        id: 'ex_h7',
        text: "Across centuries of maritime trade along the Indian Ocean, navigators synchronized departures with reversing monsoon winds, charting invisible corridors between Malabar pepper ports, Arabian frankincense markets, and East African timber harbors. Merchants forged enduring credit networks grounded in reputation, multilingual correspondence, and standardized weights that functioned smoothly without centralized empires. Beneath the bustling warehouses and stone lighthouses, shipwrights honed joinery techniques suited to turbulent swells while astronomers refined celestial tables at dusk. Understanding history through these intertwined commercial and cultural currents reveals how deeply interconnected distant civilizations have always been.",
        difficulty: 'hard',
        category: 'stories',
    },
    {
        id: 'ex_h8',
        text: "Championship Marathon Round (200+ words): High-performance execution under competitive pressure is rarely achieved through raw adrenaline alone; rather, it emerges from disciplined preparation, deliberate feedback loops, and emotional composure when unexpected friction appears. Consider how experienced typists approach an unforgiving ten-minute national final containing unfamiliar terminology, nested punctuation, fluctuating sentence rhythms, and dense numerical strings. During the opening sixty seconds, impulsive competitors frequently sprint beyond their sustainable threshold, triggering clusters of rushed transpositions that erode both confidence and accuracy. Calm professionals adopt an entirely different cadence: they establish steady breathing, relax their shoulders, maintain neutral wrist posture, and keep their gaze anchored two to three words ahead of the active cursor. Whenever a stray mistake occurs, they resist frantic double-backspacing and immediately re-center on the upcoming syllable. Across hundreds of words, that quiet consistency compounds effortlessly—producing superior net speed, minimal error penalties, and resilient focus all the way to the final period.",
        difficulty: 'hard',
        category: 'motivation',
    },
    {
        id: 'ex_h9',
        text: "Quantum error correction addresses the fundamental fragility of physical qubits, whose superposed and entangled states decohere rapidly when exposed to microscopic thermal fluctuations or electromagnetic noise. Rather than isolating a single pristine qubit indefinitely, fault-tolerant architectures encode logical information redundantly across grids of neighboring physical qubits monitored continuously by stabilizer measurements. Surface codes, among the most promising planar designs, tolerate comparatively generous physical error rates yet impose steep hardware overhead requiring thousands of physical components per reliable logical qubit. Breakthroughs in cryogenic control electronics, photonic interconnects, and low-overhead LDPC codes will determine whether practical fault-tolerant quantum computation arrives within the coming decade.",
        difficulty: 'hard',
        category: 'tech',
    },
    {
        id: 'ex_h10',
        text: "Numeric & Symbol Marathon: [Batch #09-A] 104, 298, 376, 481, 592, 603, 748, 819, 950; Rates: 7.25%, 11.80%, 14.35%, -2.60%, +19.45%; Ratios: (3:4), (7:12), (15:28); Dates: 01/04/2026, 15/08/2026, 26/01/2027; IDs: ZT-2026-0041, ZT-2026-0198, ZT-2026-0872; Check: (48 * 25) / 12 = 100.00; Currency: $1,250.50 | €980.25 | ₹1,04,750.00; Status: [VERIFIED] -> OK!",
        difficulty: 'hard',
        category: 'drills',
    },
];

// ════════════════════ BACKWARD COMPATIBLE ARRAYS ════════════════════
export const easyParagraphs = PARAGRAPH_LIBRARY.filter(p => p.difficulty === 'easy').map(p => p.text);
export const mediumParagraphs = PARAGRAPH_LIBRARY.filter(p => p.difficulty === 'medium').map(p => p.text);
export const hardParagraphs = PARAGRAPH_LIBRARY.filter(p => p.difficulty === 'hard').map(p => p.text);
export const paragraphs = PARAGRAPH_LIBRARY.map(p => p.text);

// ════════════════════ ADVANCED SHUFFLE & RANDOMIZER ENGINE ════════════════════
/**
 * Intelligently retrieves a fresh, non-repeating paragraph based on criteria.
 * @param {Object} options
 * @param {string} [options.difficulty='medium'] - 'easy' | 'medium' | 'hard' | 'all'
 * @param {string} [options.length='any'] - 'short' | 'medium' | 'long' | 'marathon' | 'any'
 * @param {string} [options.category='all'] - 'tech' | 'motivation' | 'science' | 'stories' | 'business' | 'drills' | 'all'
 * @param {string} [options.excludeText=''] - The currently displayed text to ensure a fresh, changed output
 * @returns {string} Shuffled paragraph text
 */
export const getShuffledParagraph = ({
    difficulty = 'medium',
    length = 'any',
    category = 'all',
    excludeText = '',
} = {}) => {
    let pool = PARAGRAPH_LIBRARY;

    // Filter by difficulty if not 'all'
    if (difficulty && difficulty !== 'all') {
        const diffLower = difficulty.toLowerCase();
        pool = pool.filter(p => p.difficulty === diffLower);
    }

    // Filter by category if not 'all'
    if (category && category !== 'all') {
        pool = pool.filter(p => p.category === category);
    }

    // Filter by length range if specified
    if (length && length !== 'any') {
        const lenConfig = PARAGRAPH_LENGTHS.find(l => l.id === length);
        if (lenConfig) {
            pool = pool.filter(p => {
                const words = countWords(p.text);
                return words >= lenConfig.minWords && words <= lenConfig.maxWords;
            });
        }
    }

    // If filter resulted in empty pool, relax category/length
    if (pool.length === 0) {
        if (difficulty && difficulty !== 'all') {
            pool = PARAGRAPH_LIBRARY.filter(p => p.difficulty === difficulty.toLowerCase());
        } else {
            pool = PARAGRAPH_LIBRARY;
        }
    }

    // Filter out the current text to guarantee a fresh change
    let candidatePool = pool.filter(p => p.text.trim() !== (excludeText || '').trim());
    if (candidatePool.length === 0) {
        candidatePool = pool;
    }

    const selected = candidatePool[Math.floor(Math.random() * candidatePool.length)];
    return selected?.text || "The quick brown fox jumps over the lazy dog. Type with rhythm, focus on accuracy, and watch your speed rise.";
};

// Calculate recommended word count for a given duration (in seconds)
// Uses an ~85 WPM buffer so even fast typists do not finish before time expires
export const getTargetWordsForDuration = (durationSeconds = 60) => {
    const mins = Math.max(0.25, Number(durationSeconds) / 60);
    if (durationSeconds <= 15) return 35;
    if (durationSeconds <= 30) return 55;
    if (durationSeconds <= 60) return 100;
    return Math.round(mins * 85);
};

// Build a seamless, non-repeating paragraph passage sized to match duration
export const getParagraphForDuration = ({
    durationSeconds = 60,
    difficulty = 'medium',
    category = 'all',
    excludeText = '',
} = {}) => {
    const targetWords = getTargetWordsForDuration(durationSeconds);

    // Filter matching pool first, relax gracefully if too small
    let pool = PARAGRAPH_LIBRARY.filter(p =>
        (difficulty === 'all' || p.difficulty === difficulty.toLowerCase()) &&
        (category === 'all' || p.category === category)
    );
    if (pool.length < 3) {
        pool = PARAGRAPH_LIBRARY.filter(p => difficulty === 'all' || p.difficulty === difficulty.toLowerCase());
    }
    if (pool.length === 0) {
        pool = PARAGRAPH_LIBRARY;
    }

    // Fisher-Yates shuffle
    const shuffle = (arr) => {
        const copy = [...arr];
        for (let i = copy.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [copy[i], copy[j]] = [copy[j], copy[i]];
        }
        return copy;
    };

    const chunks = [];
    let totalWords = 0;
    let guard = 0;

    while (totalWords < targetWords && guard < 25) {
        guard++;
        let candidates = shuffle(pool);
        // Avoid repeating the exact same text as the previous run on the first chunk
        if (chunks.length === 0 && excludeText) {
            const filtered = candidates.filter(p => p.text.trim() !== excludeText.trim());
            if (filtered.length > 0) candidates = filtered;
        }
        for (const item of candidates) {
            chunks.push(item.text.trim());
            totalWords += countWords(item.text);
            if (totalWords >= targetWords) break;
        }
    }

    return chunks.join(' ');
};

// Legacy fallback helper
export const getRandomParagraph = (difficulty = 'medium') => {
    return getShuffledParagraph({ difficulty });
};
