import type {
  Announcement,
  ConfusionSignal,
  Course,
  DiscussionPost,
  Enrollment,
  LessonActivity,
  LoginEvent,
  Submission,
  UserAccount,
} from "./types";

export const INITIAL_USERS: UserAccount[] = [
  {
    id: "stu-alex",
    name: "Alex Rivera",
    email: "alex@manabi.edu",
    password: "pass",
    role: "student",
    avatarInitials: "AR",
    majorOrDepartment: "B.S. Computer Science & Music Tech",
  },
  {
    id: "stu-maya",
    name: "Maya Lin",
    email: "maya@manabi.edu",
    password: "pass",
    role: "student",
    avatarInitials: "ML",
    majorOrDepartment: "M.S. Machine Intelligence",
  },
  {
    id: "stu-jordan",
    name: "Jordan Patel",
    email: "jordan@manabi.edu",
    password: "pass",
    role: "student",
    avatarInitials: "JP",
    majorOrDepartment: "B.A. Economics & Bioengineering",
  },
  {
    id: "stu-sora",
    name: "Sora Takahashi",
    email: "sora@manabi.edu",
    password: "pass",
    role: "student",
    avatarInitials: "ST",
    majorOrDepartment: "B.S. Distributed Systems",
  },
  {
    id: "inst-elena",
    name: "Dr. Elena Vance",
    email: "elena@manabi.edu",
    password: "pass",
    role: "instructor",
    avatarInitials: "EV",
    majorOrDepartment: "Faculty · AI, Bioengineering & Acoustics",
  },
  {
    id: "inst-marcus",
    name: "Prof. Marcus Chen",
    email: "marcus@manabi.edu",
    password: "pass",
    role: "instructor",
    avatarInitials: "MC",
    majorOrDepartment: "Faculty · Systems, Economics & History",
  },
];

export const ACTIVE_STUDENT: UserAccount = INITIAL_USERS[0];
export const ACTIVE_INSTRUCTOR: UserAccount = INITIAL_USERS[4];

export const INITIAL_COURSES: Course[] = [
  {
    id: "course-ml-301",
    code: "CS-301",
    title: "Applied Machine Learning & Neural Systems",
    subtitle:
      "Optimization geometry, Transformer attention architectures, double descent, and production evaluation.",
    category: "Computer Science & AI",
    level: "Intermediate",
    instructorId: "inst-elena",
    instructorName: "Dr. Elena Vance",
    published: true,
    accentColor: "#2563eb",
    modules: [
      {
        id: "mod-ml-1",
        courseId: "course-ml-301",
        title: "Module 1: Optimization & Loss Landscapes",
        description: "How gradient methods navigate high-dimensional curvature and saddle regions.",
        orderIndex: 1,
        lessons: [
          {
            id: "les-ml-1-1",
            moduleId: "mod-ml-1",
            courseId: "course-ml-301",
            title: "1.1 Gradient Descent, Ravines & Saddle Points",
            type: "reading",
            durationMinutes: 15,
            sections: [
              {
                id: "sec-ml-1-1a",
                heading: "Why Negative Gradients Zig-Zag in Ravines",
                body: "Gradient descent updates parameters using θ_{t+1} = θ_t - η∇L(θ_t). While -∇L always points in the steepest local descent direction, steepest locally does not mean pointing directly toward the global minimum. In elongated valleys where curvature along one axis is 50x steeper than along the valley floor, the gradient points almost perpendicular to the valley axis, causing violent zig-zagging if η exceeds 2 / λ_max.",
                keyTakeaway:
                  "Stability depends on the largest Hessian eigenvalue: η must stay below 2 / λ_max.",
              },
              {
                id: "sec-ml-1-1b",
                heading: "Momentum as Exponential Velocity Averaging",
                body: "Classical momentum introduces a velocity vector v_t = βv_{t-1} - η∇L(θ_t). Because oscillatory components across steep ravine walls flip sign every step, they average out toward zero. Meanwhile, consistent slopes along the valley floor accumulate constructively, accelerating progress across flat plateaus.",
                keyTakeaway:
                  "Momentum cancels orthogonal oscillation while amplifying consistent valley progress.",
              },
              {
                id: "sec-ml-1-1c",
                heading: "Saddle Points Dominate High Dimensions",
                body: "In millions of parameters, a true local minimum requires every single Hessian eigenvalue to be positive simultaneously—exponentially rare compared to saddle points where some directions curve up and others curve down. Stochastic noise and momentum escape flat saddle plateaus.",
                keyTakeaway:
                  "High-dimensional training stalls at saddle plateaus far more often than local minima.",
              },
            ],
            flashcards: [
              {
                id: "fc-ml-1",
                front: "What is the maximum stable learning rate η in terms of Hessian curvature λ_max?",
                back: "η < 2 / λ_max. Exceeding this threshold causes divergence along the steepest eigenvector.",
              },
              {
                id: "fc-ml-2",
                front: "Why are local minima rare in 1,000,000-dimensional neural nets?",
                back: "All 1,000,000 eigenvalues must be positive at once; most critical points are saddle points with mixed signs.",
              },
            ],
          },
          {
            id: "les-ml-1-2",
            moduleId: "mod-ml-1",
            courseId: "course-ml-301",
            title: "1.2 Checkpoint Quiz: Curvature & Stability",
            type: "quiz",
            durationMinutes: 10,
            dueDate: "2026-12-21",
            points: 20,
            quizQuestions: [
              {
                id: "q-ml-1",
                prompt:
                  "In a narrow elliptical ravine with λ_max = 100 and λ_min = 1, what happens when η = 0.03 without momentum?",
                options: [
                  "Updates diverge/oscillate violently because η > 2/λ_max = 0.02",
                  "Updates converge straight to the minimum in 3 steps",
                  "Gradient norm drops immediately to zero",
                  "Hessian eigenvalues automatically equalize",
                ],
                correctIndex: 0,
                explanation:
                  "The stability threshold is η < 2 / λ_max = 0.02. At 0.03, steps overshoot across the steep axis.",
              },
              {
                id: "q-ml-2",
                prompt:
                  "Why are true local minima exponentially rarer than saddle points in 100,000-dimensional parameter spaces?",
                options: [
                  "All 100,000 Hessian eigenvalues would need to be positive simultaneously",
                  "Gradient descent cannot compute derivatives above 1,000 dimensions",
                  "Loss functions in deep learning are strictly convex",
                  "Batch normalization removes all curvature",
                ],
                correctIndex: 0,
                explanation:
                  "Having even a single negative eigenvalue makes a critical point a saddle point rather than a local minimum.",
              },
            ],
          },
          {
            id: "les-ml-1-3",
            moduleId: "mod-ml-1",
            courseId: "course-ml-301",
            title: "1.3 Assignment: Diagnosing Training Divergence",
            type: "assignment",
            durationMinutes: 30,
            dueDate: "2026-12-23",
            points: 100,
            assignmentPrompt:
              "Scenario: A 12-layer Transformer model trains smoothly until step 2,400, then loss spikes to NaN right after a steep batch. Explain (1) how gradient curvature and learning rate interact during the spike, (2) why AdamW vs raw SGD behaves differently, and (3) two concrete interventions (e.g., gradient norm clipping, warmup, weight decay) with exact mechanisms.",
            rubric: [
              {
                id: "rub-ml-1",
                title: "Curvature & Stability Diagnosis",
                description:
                  "Correctly links sudden NaN explosion to high local curvature (λ_max) exceeding step-size stability bounds.",
                maxPoints: 35,
              },
              {
                id: "rub-ml-2",
                title: "Optimizer Mechanics (AdamW vs SGD)",
                description:
                  "Explains per-parameter second-moment scaling (v_t) and how stale variance estimates can briefly amplify outlier gradients.",
                maxPoints: 30,
              },
              {
                id: "rub-ml-3",
                title: "Concrete Mitigations & Justification",
                description:
                  "Proposes at least two actionable fixes (e.g., global gradient clipping, LR warmup, lower β2) with clear causal reasoning.",
                maxPoints: 35,
              },
            ],
          },
        ],
      },
      {
        id: "mod-ml-2",
        courseId: "course-ml-301",
        title: "Module 2: Transformer Self-Attention",
        description: "Content-addressable routing, √d_k scaling, and multi-head subspaces.",
        orderIndex: 2,
        lessons: [
          {
            id: "les-ml-2-1",
            moduleId: "mod-ml-2",
            courseId: "course-ml-301",
            title: "2.1 Query-Key-Value Routing & Scaled Dot Products",
            type: "reading",
            durationMinutes: 18,
            sections: [
              {
                id: "sec-ml-2-1a",
                heading: "Why Separate Q, K, and V Projections?",
                body: "Unlike symmetric cosine similarity, self-attention projects each token embedding into three distinct learned subspaces: Query (what this token seeks), Key (what relevance signature a token advertises), and Value (the payload transferred if matched). Because W_Q ≠ W_K, attention patterns are asymmetric—pronouns can strongly attend to antecedents without nouns attending equally back.",
                keyTakeaway:
                  "Separate Q and K projections allow asymmetric, context-dependent routing across tokens.",
              },
              {
                id: "sec-ml-2-1b",
                heading: "The Mathematical Reason for Dividing by √d_k",
                body: "If components of q and k have mean 0 and variance 1, their dot product q·k has variance d_k (std = √d_k). For d_k = 512, dot products swing around ±22, pushing softmax(QKᵀ) into saturated 0/1 cliffs where gradients vanish. Dividing by √d_k restores unit variance.",
                keyTakeaway:
                  "1/√d_k prevents softmax saturation and vanishing gradients as head dimension scales.",
              },
            ],
            flashcards: [
              {
                id: "fc-ml-3",
                front: "Why does self-attention divide QKᵀ by √d_k?",
                back: "Dot products of d_k unit-variance vectors have std √d_k; without scaling, softmax saturates and gradients vanish.",
              },
            ],
          },
          {
            id: "les-ml-2-2",
            moduleId: "mod-ml-2",
            courseId: "course-ml-301",
            title: "2.2 Oral Mastery Check: Defend Self-Attention Mechanics",
            type: "oral_defense",
            durationMinutes: 10,
            dueDate: "2026-12-26",
            points: 50,
            oralPrompt: {
              question:
                "Explain in your own words: (1) Why removing 1/√d_k breaks backpropagation in large heads, and (2) why decoder language models still fail without causal masking and positional encodings.",
              keyConcepts: ["variance", "softmax", "vanishing", "causal", "position"],
            },
          },
        ],
      },
      {
        id: "mod-ml-3",
        courseId: "course-ml-301",
        title: "Module 3: Double Descent & Generalization",
        description: "Why overparameterized networks generalize past the interpolation threshold.",
        orderIndex: 3,
        lessons: [
          {
            id: "les-ml-3-1",
            moduleId: "mod-ml-3",
            courseId: "course-ml-301",
            title: "3.1 Benign Overfitting & Minimum-Norm Interpolation",
            type: "reading",
            durationMinutes: 16,
            sections: [
              {
                id: "sec-ml-3-1a",
                heading: "The Interpolation Spike at p ≈ N",
                body: "When model parameters p roughly equal dataset size N, there is essentially a single jagged function capable of interpolating noisy training labels—causing test error to spike dramatically. Increasing capacity far past N (p ≫ N) opens infinitely many zero-loss solutions, letting gradient descent converge to the smoothest minimum-norm interpolator.",
                keyTakeaway:
                  "Test error often drops again in the heavily overparameterized regime.",
              },
            ],
          },
        ],
      },
    ],
  },
  {
    id: "course-sys-240",
    code: "SYS-240",
    title: "Distributed Systems & Fault-Tolerant Architecture",
    subtitle:
      "Network partitions, Raft consensus quorums, vector clocks, and consistency models in production.",
    category: "Systems Engineering",
    level: "Advanced",
    instructorId: "inst-marcus",
    instructorName: "Prof. Marcus Chen",
    published: true,
    accentColor: "#0f766e",
    modules: [
      {
        id: "mod-sys-1",
        courseId: "course-sys-240",
        title: "Module 1: CAP Theorem, Partitions & Quorums",
        description: "Designing reliable replication when datacenter networks split.",
        orderIndex: 1,
        lessons: [
          {
            id: "les-sys-1-1",
            moduleId: "mod-sys-1",
            courseId: "course-sys-240",
            title: "1.1 Why 'Pick Any 2 of 3' in CAP Is Misleading",
            type: "reading",
            durationMinutes: 14,
            sections: [
              {
                id: "sec-sys-1-1a",
                heading: "Partitions Are Physical Realities, Not Settings",
                body: "In any multi-node networked system, dropped packets, switch failures, and GC pauses inevitably cause partitions (P). You cannot opt out of physics. The real architectural choice is how the system behaves DURING a partition: refuse writes on the minority side for Linearizability (CP), or keep accepting writes on both sides and merge conflicts later (AP).",
                keyTakeaway:
                  "CAP forces a CP vs. AP tradeoff during partitions—not an option to disable P.",
              },
              {
                id: "sec-sys-1-1b",
                heading: "Majority Quorum Intersection (Q > N/2)",
                body: "Consensus protocols like Raft and Paxos require a strict majority (⌊N/2⌋ + 1) to elect a leader or commit log entries. Any two majority subsets of N nodes must overlap in at least one node, guaranteeing two partitioned halves can never independently commit conflicting states.",
                keyTakeaway:
                  "Strict majority overlap prevents split-brain dual leaders.",
              },
            ],
            flashcards: [
              {
                id: "fc-sys-1",
                front: "What is the Raft quorum size for a 5-node cluster vs a 4-node cluster?",
                back: "Both require 3 nodes! Thus a 4-node cluster tolerates only 1 failure (same as 3-node) and stalls completely on a 2-2 split.",
              },
            ],
          },
          {
            id: "les-sys-1-2",
            moduleId: "mod-sys-1",
            courseId: "course-sys-240",
            title: "1.2 Assignment: Split-Brain Ledger Recovery Design",
            type: "assignment",
            durationMinutes: 35,
            dueDate: "2026-12-24",
            points: 100,
            assignmentPrompt:
              "A 4-node banking ledger cluster experiences a 2-and-2 network split between Region A and Region B. Analyze (1) why a 4-node cluster fails completely during a 2-2 split whereas a 3-node cluster survives a 2-1 split, (2) why CP is mandatory for account balances, and (3) how fencing tokens prevent a stale leader from overwriting newer commits.",
            rubric: [
              {
                id: "rub-sys-1",
                title: "Quorum Math (4 vs 3 Nodes)",
                description:
                  "Computes quorum=3 for N=4 and quorum=2 for N=3, proving both halves stall in a 2-2 split.",
                maxPoints: 40,
              },
              {
                id: "rub-sys-2",
                title: "CP Tradeoff Justification",
                description:
                  "Demonstrates why AP permits double-spending during partitions.",
                maxPoints: 30,
              },
              {
                id: "rub-sys-3",
                title: "Fencing / Term Validation",
                description:
                  "Explains monotonic Raft terms or storage fencing tokens to reject stale leaders.",
                maxPoints: 30,
              },
            ],
          },
          {
            id: "les-sys-1-3",
            moduleId: "mod-sys-1",
            courseId: "course-sys-240",
            title: "1.3 Quiz: Distributed Time & Consensus",
            type: "quiz",
            durationMinutes: 10,
            dueDate: "2026-12-25",
            points: 20,
            quizQuestions: [
              {
                id: "q-sys-1",
                prompt:
                  "Why does Last-Write-Wins (LWW) using `Date.now()` wall-clock timestamps risk silent data loss?",
                options: [
                  "NTP clock skew can give a causally later reply an earlier timestamp, causing it to be overwritten",
                  "Wall-clock timestamps cannot be serialized in JSON",
                  "TCP reverses packet timestamps",
                  "LWW only works on odd node counts",
                ],
                correctIndex: 0,
                explanation:
                  "Physical clocks drift across machines; only logical/vector clocks capture happens-before causality.",
              },
            ],
          },
        ],
      },
      {
        id: "mod-sys-2",
        courseId: "course-sys-240",
        title: "Module 2: Logical & Vector Clocks",
        description: "Ordering concurrent events without synchronized atomic clocks.",
        orderIndex: 2,
        lessons: [
          {
            id: "les-sys-2-1",
            moduleId: "mod-sys-2",
            courseId: "course-sys-240",
            title: "2.1 Lamport vs. Vector Clocks & CRDTs",
            type: "reading",
            durationMinutes: 15,
            sections: [
              {
                id: "sec-sys-2-1a",
                heading: "Why Lamport Clocks Cannot Detect Concurrency",
                body: "Lamport timestamps guarantee A → B ⇒ L(A) < L(B), but NOT the converse! Two completely independent events can still satisfy L(A) < L(B). Vector clocks maintain one counter per node, enabling exact detection of causal order versus true concurrent conflicts.",
                keyTakeaway:
                  "Vector clocks distinguish causality from genuine concurrent sibling conflicts.",
              },
            ],
          },
        ],
      },
    ],
  },
  {
    id: "course-bio-210",
    code: "BIO-210",
    title: "Molecular Genetics, CRISPR & Synthetic Biology",
    subtitle:
      "Cas9 PAM targeting, DNA repair pathways (NHEJ vs HDR), prime editing, and gene drive ethics.",
    category: "Life Sciences & Biotech",
    level: "Intermediate",
    instructorId: "inst-elena",
    instructorName: "Dr. Elena Vance",
    published: true,
    accentColor: "#059669",
    modules: [
      {
        id: "mod-bio-1",
        courseId: "course-bio-210",
        title: "Module 1: CRISPR-Cas9 Mechanism & Specificity",
        description: "How guide RNAs locate 20-nt genomic targets among 3 billion base pairs.",
        orderIndex: 1,
        lessons: [
          {
            id: "les-bio-1-1",
            moduleId: "mod-bio-1",
            courseId: "course-bio-210",
            title: "1.1 PAM Recognition, R-Loop Formation & Off-Target Kinetics",
            type: "reading",
            durationMinutes: 16,
            sections: [
              {
                id: "sec-bio-1-1a",
                heading: "Why Cas9 Scans for PAM (5'-NGG-3') Before Unwinding DNA",
                body: "Instead of melting every stretch of double-stranded DNA to test RNA complementarity—which would take hours—SpCas9 first screens for the short 5'-NGG-3' Protospacer Adjacent Motif (PAM) via protein-DNA contacts. Only upon PAM binding does Cas9 pry open the duplex to test base-pairing with the 20-nt guide RNA seed region.",
                keyTakeaway:
                  "PAM gating accelerates genome search by orders of magnitude and prevents self-cleavage of the CRISPR array.",
              },
              {
                id: "sec-bio-1-1b",
                heading: "NHEJ vs. HDR: Choosing Knockout vs. Precision Repair",
                body: "Once Cas9 introduces a double-strand break, the cell chooses between error-prone Non-Homologous End Joining (NHEJ, active across the cell cycle and ideal for gene knockouts via indels) and Homology-Directed Repair (HDR, restricted mainly to S/G2 phases and required for exact sequence insertion).",
                keyTakeaway:
                  "Cas9 cuts DNA; the cell's own repair machinery determines whether the edit is a knockout or replacement.",
              },
            ],
            flashcards: [
              {
                id: "fc-bio-1",
                front: "Why doesn't Cas9 cleave the bacterial CRISPR array itself?",
                back: "The bacterial CRISPR repeat lacks the 5'-NGG-3' PAM sequence required to trigger duplex unwinding.",
              },
              {
                id: "fc-bio-2",
                front: "Which DNA repair pathway dominates in non-dividing neurons?",
                back: "NHEJ—because HDR is largely restricted to dividing cells in S/G2 phases.",
              },
            ],
          },
          {
            id: "les-bio-1-2",
            moduleId: "mod-bio-1",
            courseId: "course-bio-210",
            title: "1.2 Quiz: Gene Editing Kinetics & Repair",
            type: "quiz",
            durationMinutes: 10,
            dueDate: "2026-12-22",
            points: 20,
            quizQuestions: [
              {
                id: "q-bio-1",
                prompt:
                  "Why are mismatches in the 8–12 nt 'seed region' adjacent to the PAM far more disruptive to Cas9 cleavage than PAM-distal mismatches?",
                options: [
                  "R-loop unwinding initiates directly from the PAM-proximal seed; early mismatches stall conformational activation",
                  "The PAM-distal region does not contain nucleotides",
                  "Cas9 cuts only the PAM-distal end",
                  "NHEJ repairs PAM-proximal mismatches instantaneously",
                ],
                correctIndex: 0,
                explanation:
                  "Directional R-loop propagation starts at the PAM; mismatches near the seed destabilize early strand invasion.",
              },
            ],
          },
          {
            id: "les-bio-1-3",
            moduleId: "mod-bio-1",
            courseId: "course-bio-210",
            title: "1.3 Assignment: Designing a Sickle-Cell Prime Editing Strategy",
            type: "assignment",
            durationMinutes: 30,
            dueDate: "2026-12-26",
            points: 100,
            assignmentPrompt:
              "Explain why Prime Editing (Cas9 H840A nickase + reverse transcriptase + pegRNA) dramatically lowers indel risk compared to wild-type Cas9 HDR when correcting the HBB E6V point mutation in hematopoietic stem cells.",
            rubric: [
              {
                id: "rub-bio-1",
                title: "Double-Strand Break Avoidance",
                description:
                  "Explains single-strand nicking vs. DSB toxicity and p53 activation.",
                maxPoints: 50,
              },
              {
                id: "rub-bio-2",
                title: "pegRNA & Reverse Transcription Mechanism",
                description:
                  "Describes PBS binding, RT template synthesis, and flap resolution.",
                maxPoints: 50,
              },
            ],
          },
        ],
      },
    ],
  },
  {
    id: "course-prod-105",
    code: "PROD-105",
    title: "Mechanism Design & Behavioral Economics",
    subtitle:
      "Incentive compatibility, truthful auctions, pricing psychology, and two-sided marketplace equilibria.",
    category: "Economics & Product",
    level: "Beginner",
    instructorId: "inst-marcus",
    instructorName: "Prof. Marcus Chen",
    published: true,
    accentColor: "#7c3aed",
    modules: [
      {
        id: "mod-prod-1",
        courseId: "course-prod-105",
        title: "Module 1: Incentives & Auction Mechanics",
        description: "Designing rules where users reveal true preferences without gaming.",
        orderIndex: 1,
        lessons: [
          {
            id: "les-prod-1-1",
            moduleId: "mod-prod-1",
            courseId: "course-prod-105",
            title: "1.1 First-Price Shading vs. Vickrey Truthful Bidding",
            type: "reading",
            durationMinutes: 12,
            sections: [
              {
                id: "sec-prod-1-1a",
                heading: "Why First-Price Auctions Force Strategic Shading",
                body: "In a sealed First-Price auction, if your true valuation is $100 and you bid $100, your profit upon winning is $0. Rational bidders shade bids downward—guessing rival valuations and introducing allocative inefficiency.",
                keyTakeaway:
                  "When your bid equals your price paid, truth-telling yields zero surplus.",
              },
              {
                id: "sec-prod-1-1b",
                heading: "Decoupling Winning from Price Paid",
                body: "In a Second-Price (Vickrey) auction, the highest bidder wins but pays the second-highest bid. Your own bid determines only whether you win—not what you pay—making truthful bidding v_i a weakly dominant strategy.",
                keyTakeaway:
                  "Decoupling allocation from payment makes honesty optimal regardless of rivals.",
              },
            ],
          },
          {
            id: "les-prod-1-2",
            moduleId: "mod-prod-1",
            courseId: "course-prod-105",
            title: "1.2 Oral Mastery Check: Auction Mechanism Tradeoffs",
            type: "oral_defense",
            durationMinutes: 10,
            dueDate: "2026-12-27",
            points: 50,
            oralPrompt: {
              question:
                "Explain why shading below your true value in a Vickrey auction never saves you money, and name one real-world reason digital ad exchanges shifted back toward First-Price auctions.",
              keyConcepts: ["second-highest", "dominant", "lose", "credibility", "header"],
            },
          },
        ],
      },
    ],
  },
  {
    id: "course-hist-180",
    code: "HIST-180",
    title: "Modern Geopolitics, Trade & Industrial Revolutions",
    subtitle:
      "Energy transitions, maritime chokepoints, Bretton Woods monetary order, and semiconductor supply chains.",
    category: "History & Policy",
    level: "Beginner",
    instructorId: "inst-marcus",
    instructorName: "Prof. Marcus Chen",
    published: true,
    accentColor: "#d97706",
    modules: [
      {
        id: "mod-hist-1",
        courseId: "course-hist-180",
        title: "Module 1: Energy Regimes & Monetary Architecture",
        description: "How coal, oil, and dollar liquidity reshaped global power.",
        orderIndex: 1,
        lessons: [
          {
            id: "les-hist-1-1",
            moduleId: "mod-hist-1",
            courseId: "course-hist-180",
            title: "1.1 Bretton Woods, Triffin Dilemma & Trade Chokepoints",
            type: "reading",
            durationMinutes: 14,
            sections: [
              {
                id: "sec-hist-1-1a",
                heading: "The Triffin Dilemma in Reserve Currencies",
                body: "Under Bretton Woods (1944–1971), the US dollar was redeemable for gold at $35/oz while serving as global trade liquidity. Economist Robert Triffin proved the paradox: supplying enough dollars for growing world trade required persistent US deficits that inevitably undermined confidence in gold convertibility.",
                keyTakeaway:
                  "A national currency acting as global reserve faces an inherent tension between domestic stability and global liquidity.",
              },
            ],
            flashcards: [
              {
                id: "fc-hist-1",
                front: "What is the Triffin Dilemma?",
                back: "A reserve-currency issuer must run deficits to supply global liquidity, which eventually erodes confidence in the currency's backing.",
              },
            ],
          },
          {
            id: "les-hist-1-2",
            moduleId: "mod-hist-1",
            courseId: "course-hist-180",
            title: "1.2 Assignment: Maritime Chokepoint Resilience Memo",
            type: "assignment",
            durationMinutes: 25,
            dueDate: "2026-12-29",
            points: 100,
            assignmentPrompt:
              "Draft a brief policy memo comparing supply-chain vulnerability across the Strait of Malacca vs. the Suez Canal, evaluating buffer inventory cost vs. reshoring.",
            rubric: [
              {
                id: "rub-hist-1",
                title: "Geographic & Economic Analysis",
                description: "Quantifies trade dependencies and rerouting bottlenecks accurately.",
                maxPoints: 50,
              },
              {
                id: "rub-hist-2",
                title: "Policy Tradeoff Realism",
                description: "Balances just-in-time cost against strategic resilience.",
                maxPoints: 50,
              },
            ],
          },
        ],
      },
    ],
  },
  {
    id: "course-mus-140",
    code: "MUS-140",
    title: "Digital Audio Synthesis, Acoustics & Mixing",
    subtitle:
      "Fourier harmonics, FM modulation index, dynamic range compression, and stereo phase coherence.",
    category: "Music & Audio Arts",
    level: "Beginner",
    instructorId: "inst-elena",
    instructorName: "Dr. Elena Vance",
    published: true,
    accentColor: "#db2777",
    modules: [
      {
        id: "mod-mus-1",
        courseId: "course-mus-140",
        title: "Module 1: Timbre, Harmonics & Compression",
        description: "Shaping frequency spectra and transient punch in the mix.",
        orderIndex: 1,
        lessons: [
          {
            id: "les-mus-1-1",
            moduleId: "mod-mus-1",
            courseId: "course-mus-140",
            title: "1.1 Attack/Release Envelopes & Phase Cancellation",
            type: "reading",
            durationMinutes: 14,
            sections: [
              {
                id: "sec-mus-1-1a",
                heading: "How Compressor Attack Time Controls Transient Punch",
                body: "A compressor reduces gain once a signal crosses threshold by ratio R:1. Setting a fast attack (1 ms) clamps down immediately on the initial drum transient, pushing the instrument back in the mix. A slower attack (25 ms) lets the initial snap pass through untouched before clamping the sustain tail, creating punchier drums.",
                keyTakeaway:
                  "Slow attack preserves percussive punch; fast attack tames harsh peaks and pushes sources backward.",
              },
            ],
          },
          {
            id: "les-mus-1-2",
            moduleId: "mod-mus-1",
            courseId: "course-mus-140",
            title: "1.2 Quiz: Harmonics & Dynamics",
            type: "quiz",
            durationMinutes: 8,
            dueDate: "2026-12-28",
            points: 20,
            quizQuestions: [
              {
                id: "q-mus-1",
                prompt:
                  "What happens if two identical bass tracks are panned hard left and right with one polarity-inverted, then summed to mono?",
                options: [
                  "Complete destructive phase cancellation (silence)",
                  "Doubled +6 dB bass loudness",
                  "Higher harmonic distortion only",
                  "Wider stereo image in mono",
                ],
                correctIndex: 0,
                explanation:
                  "Summing x(t) + (-x(t)) equals zero everywhere—always check mixes in mono!",
              },
            ],
          },
        ],
      },
    ],
  },
];

export const INITIAL_ENROLLMENTS: Enrollment[] = [
  // Alex Rivera (default logged-in student)
  {
    id: "enr-alex-ml",
    courseId: "course-ml-301",
    studentId: "stu-alex",
    studentName: "Alex Rivera",
    studentEmail: "alex@manabi.edu",
    completedLessonIds: ["les-ml-1-1", "les-ml-1-2"],
    lastAccessedLessonId: "les-ml-1-3",
    enrolledAt: "2026-12-01",
  },
  {
    id: "enr-alex-sys",
    courseId: "course-sys-240",
    studentId: "stu-alex",
    studentName: "Alex Rivera",
    studentEmail: "alex@manabi.edu",
    completedLessonIds: ["les-sys-1-1"],
    lastAccessedLessonId: "les-sys-1-2",
    enrolledAt: "2026-12-04",
  },
  {
    id: "enr-alex-mus",
    courseId: "course-mus-140",
    studentId: "stu-alex",
    studentName: "Alex Rivera",
    studentEmail: "alex@manabi.edu",
    completedLessonIds: ["les-mus-1-1", "les-mus-1-2"],
    lastAccessedLessonId: "les-mus-1-2",
    enrolledAt: "2026-12-06",
  },
  // Maya Lin
  {
    id: "enr-maya-ml",
    courseId: "course-ml-301",
    studentId: "stu-maya",
    studentName: "Maya Lin",
    studentEmail: "maya@manabi.edu",
    completedLessonIds: ["les-ml-1-1", "les-ml-1-2", "les-ml-1-3", "les-ml-2-1"],
    lastAccessedLessonId: "les-ml-2-2",
    enrolledAt: "2026-12-01",
  },
  {
    id: "enr-maya-bio",
    courseId: "course-bio-210",
    studentId: "stu-maya",
    studentName: "Maya Lin",
    studentEmail: "maya@manabi.edu",
    completedLessonIds: ["les-bio-1-1", "les-bio-1-2"],
    lastAccessedLessonId: "les-bio-1-3",
    enrolledAt: "2026-12-02",
  },
  // Jordan Patel
  {
    id: "enr-jordan-ml",
    courseId: "course-ml-301",
    studentId: "stu-jordan",
    studentName: "Jordan Patel",
    studentEmail: "jordan@manabi.edu",
    completedLessonIds: ["les-ml-1-1"],
    lastAccessedLessonId: "les-ml-1-1",
    enrolledAt: "2026-12-03",
  },
  {
    id: "enr-jordan-prod",
    courseId: "course-prod-105",
    studentId: "stu-jordan",
    studentName: "Jordan Patel",
    studentEmail: "jordan@manabi.edu",
    completedLessonIds: ["les-prod-1-1"],
    lastAccessedLessonId: "les-prod-1-2",
    enrolledAt: "2026-12-05",
  },
  // Sora Takahashi
  {
    id: "enr-sora-sys",
    courseId: "course-sys-240",
    studentId: "stu-sora",
    studentName: "Sora Takahashi",
    studentEmail: "sora@manabi.edu",
    completedLessonIds: ["les-sys-1-1", "les-sys-1-3"],
    lastAccessedLessonId: "les-sys-1-2",
    enrolledAt: "2026-12-04",
  },
];

export const INITIAL_SUBMISSIONS: Submission[] = [
  {
    id: "sub-alex-quiz-1",
    courseId: "course-ml-301",
    lessonId: "les-ml-1-2",
    lessonTitle: "1.2 Checkpoint Quiz: Curvature & Stability",
    studentId: "stu-alex",
    studentName: "Alex Rivera",
    type: "quiz",
    content: "Auto-graded quiz attempt: 2/2 correct",
    submittedAt: "2026-12-16 14:20",
    status: "graded",
    score: 20,
    maxPoints: 20,
    instructorFeedback: "Perfect score on curvature stability bounds and saddle geometry.",
  },
  {
    id: "sub-alex-mus-1",
    courseId: "course-mus-140",
    lessonId: "les-mus-1-2",
    lessonTitle: "1.2 Quiz: Harmonics & Dynamics",
    studentId: "stu-alex",
    studentName: "Alex Rivera",
    type: "quiz",
    content: "Auto-graded quiz attempt: 1/1 correct",
    submittedAt: "2026-12-17 11:10",
    status: "graded",
    score: 20,
    maxPoints: 20,
    instructorFeedback: "Spot-on understanding of mono phase cancellation.",
  },
  {
    id: "sub-maya-assign-1",
    courseId: "course-ml-301",
    lessonId: "les-ml-1-3",
    lessonTitle: "1.3 Assignment: Diagnosing Training Divergence",
    studentId: "stu-maya",
    studentName: "Maya Lin",
    type: "assignment",
    content:
      "At step 2,400, an outlier batch creates high local Hessian curvature (λ_max spike), so the effective step exceeds 2/λ_max and diverges to NaN. Unlike raw SGD, AdamW normalizes by sqrt(v_t), which can lag behind sudden curvature spikes if β2=0.999 keeps v_t small before catching up. To fix this, apply global gradient norm clipping (max_norm=1.0) to cap outlier steps and use a learning rate warmup + slightly lower β2=0.95 so second moments adapt faster.",
    submittedAt: "2026-12-17 19:05",
    status: "pending",
    score: null,
    maxPoints: 100,
    instructorFeedback: "",
  },
  {
    id: "sub-jordan-assign-1",
    courseId: "course-ml-301",
    lessonId: "les-ml-1-3",
    lessonTitle: "1.3 Assignment: Diagnosing Training Divergence",
    studentId: "stu-jordan",
    studentName: "Jordan Patel",
    type: "assignment",
    content:
      "The loss probably went to NaN because the model overfit the data. I would lower the learning rate and train for fewer epochs.",
    submittedAt: "2026-12-18 09:12",
    status: "pending",
    score: null,
    maxPoints: 100,
    instructorFeedback: "",
  },
  {
    id: "sub-sora-sys-1",
    courseId: "course-sys-240",
    lessonId: "les-sys-1-2",
    lessonTitle: "1.2 Assignment: Split-Brain Ledger Recovery Design",
    studentId: "stu-sora",
    studentName: "Sora Takahashi",
    type: "assignment",
    content:
      "For N=4, majority quorum is floor(4/2)+1 = 3. In a 2-2 network split, neither partition reaches quorum=3 so both sides stall, whereas N=3 (quorum=2) keeps the 2-node majority alive. For banking balances, CP is mandatory so two partitions cannot both debit the same account (AP double-spend). After recovery, monotonic Raft term fencing tokens ensure a deposed old leader cannot overwrite newer storage commits.",
    submittedAt: "2026-12-18 10:45",
    status: "pending",
    score: null,
    maxPoints: 100,
    instructorFeedback: "",
  },
  {
    id: "sub-maya-bio-1",
    courseId: "course-bio-210",
    lessonId: "les-bio-1-3",
    lessonTitle: "1.3 Assignment: Designing a Sickle-Cell Prime Editing Strategy",
    studentId: "stu-maya",
    studentName: "Maya Lin",
    type: "assignment",
    content:
      "Prime editing avoids double-strand breaks (DSBs) by using a Cas9 H840A nickase fused to reverse transcriptase. Avoiding DSBs prevents p53 DNA-damage apoptosis and large chromosomal deletions. The pegRNA supplies both the primer binding site (PBS) and RT template encoding the wild-type codon, followed by cellular 5'/3' flap resolution.",
    submittedAt: "2026-12-18 11:30",
    status: "pending",
    score: null,
    maxPoints: 100,
    instructorFeedback: "",
  },
];

export const INITIAL_CONFUSION_SIGNALS: ConfusionSignal[] = [
  {
    id: "conf-1",
    courseId: "course-ml-301",
    lessonId: "les-ml-2-1",
    lessonTitle: "2.1 Query-Key-Value Routing & Scaled Dot Products",
    sectionId: "sec-ml-2-1b",
    sectionHeading: "The Mathematical Reason for Dividing by √d_k",
    count: 14,
    lastReportedAt: "18m ago",
  },
  {
    id: "conf-2",
    courseId: "course-bio-210",
    lessonId: "les-bio-1-1",
    lessonTitle: "1.1 PAM Recognition, R-Loop Formation & Off-Target Kinetics",
    sectionId: "sec-bio-1-1a",
    sectionHeading: "Why Cas9 Scans for PAM (5'-NGG-3') Before Unwinding DNA",
    count: 11,
    lastReportedAt: "42m ago",
  },
  {
    id: "conf-3",
    courseId: "course-ml-301",
    lessonId: "les-ml-1-1",
    lessonTitle: "1.1 Gradient Descent, Ravines & Saddle Points",
    sectionId: "sec-ml-1-1a",
    sectionHeading: "Why Negative Gradients Zig-Zag in Ravines",
    count: 9,
    lastReportedAt: "1h ago",
  },
  {
    id: "conf-4",
    courseId: "course-sys-240",
    lessonId: "les-sys-1-1",
    lessonTitle: "1.1 Why 'Pick Any 2 of 3' in CAP Is Misleading",
    sectionId: "sec-sys-1-1b",
    sectionHeading: "Majority Quorum Intersection (Q > N/2)",
    count: 7,
    lastReportedAt: "3h ago",
  },
];

export const INITIAL_DISCUSSIONS: DiscussionPost[] = [
  {
    id: "disc-1",
    courseId: "course-ml-301",
    authorName: "Maya Lin",
    authorRole: "student",
    title: "Why doesn't gradient clipping hurt normal convergence?",
    body: "If we cap global gradient norm at 1.0, won't that slow down training when the model is legitimately far from the minimum?",
    createdAt: "Yesterday",
    replies: [
      {
        id: "rep-1",
        authorName: "Manabi AI TA",
        authorRole: "ai_ta",
        body: "Great question (see Section 1.1): Global norm clipping preserves the exact direction of ∇L and only rescales magnitude during rare sharp-curvature spikes. During normal smooth steps where ||∇L|| < 1.0, clipping is completely inactive.",
        createdAt: "Yesterday",
      },
    ],
  },
  {
    id: "disc-2",
    courseId: "course-bio-210",
    authorName: "Alex Rivera",
    authorRole: "student",
    title: "Can Prime Editing work in non-dividing neurons?",
    body: "Since HDR fails in post-mitotic neurons, does Prime Editing bypass that limitation?",
    createdAt: "4h ago",
    replies: [
      {
        id: "rep-2",
        authorName: "Manabi AI TA",
        authorRole: "ai_ta",
        body: "Yes! Prime Editing relies on reverse transcription from a pegRNA template and cellular flap equilibration/mismatch repair rather than S/G2-restricted homologous recombination, making it active in non-dividing cells.",
        createdAt: "4h ago",
      },
    ],
  },
];

export const INITIAL_ANNOUNCEMENTS: Announcement[] = [
  {
    id: "ann-1",
    courseId: "course-ml-301",
    courseCode: "CS-301",
    title: "Assignment 1.3 & Oral Mastery Check Deadlines",
    body: "Use the AI Pre-Flight Rubric Coach inside Assignment 1.3 before your final submission. Module 2 Oral Mastery Defense opens this week.",
    createdAt: "2h ago",
  },
  {
    id: "ann-2",
    courseId: "course-bio-210",
    courseCode: "BIO-210",
    title: "New CRISPR Flashcard Deck & Prime Editing Assignment Live",
    body: "Practice PAM recognition & NHEJ vs HDR flashcards inside Lesson 1.1 before taking the Module 1 Checkpoint Quiz.",
    createdAt: "5h ago",
  },
  {
    id: "ann-3",
    courseId: "course-sys-240",
    courseCode: "SYS-240",
    title: "Office Hours: Quorum Math & Split-Brain Recovery",
    body: "Review Section 1.1b before attempting the 4-node banking cluster design assignment.",
    createdAt: "1d ago",
  },
];

export const INITIAL_LOGIN_EVENTS: LoginEvent[] = [
  { id: "login-alex-1", userId: "stu-alex", userName: "Alex Rivera", role: "student", timestamp: "2026-12-18 18:42", device: "Chrome · Windows", location: "Tokyo, Japan" },
  { id: "login-maya-1", userId: "stu-maya", userName: "Maya Lin", role: "student", timestamp: "2026-12-18 17:18", device: "Safari · macOS", location: "San Francisco, US" },
  { id: "login-elena-1", userId: "inst-elena", userName: "Dr. Elena Vance", role: "instructor", timestamp: "2026-12-18 16:55", device: "Chrome · macOS", location: "Boston, US" },
  { id: "login-jordan-1", userId: "stu-jordan", userName: "Jordan Patel", role: "student", timestamp: "2026-12-18 15:31", device: "Edge · Windows", location: "London, UK" },
  { id: "login-sora-1", userId: "stu-sora", userName: "Sora Takahashi", role: "student", timestamp: "2026-12-18 14:06", device: "Chrome · Android", location: "Osaka, Japan" },
];

export const INITIAL_LESSON_ACTIVITIES: LessonActivity[] = [
  { id: "act-1", userId: "stu-alex", userName: "Alex Rivera", courseId: "course-ml-301", courseCode: "CS-301", lessonId: "les-ml-1-3", lessonTitle: "1.3 Assignment: Diagnosing Training Divergence", action: "opened", timestamp: "2026-12-18 18:44", durationMinutes: 18 },
  { id: "act-2", userId: "stu-maya", userName: "Maya Lin", courseId: "course-bio-210", courseCode: "BIO-210", lessonId: "les-bio-1-3", lessonTitle: "1.3 Assignment: Designing a Sickle-Cell Prime Editing Strategy", action: "submitted", timestamp: "2026-12-18 11:30", durationMinutes: 42 },
  { id: "act-3", userId: "stu-alex", userName: "Alex Rivera", courseId: "course-mus-140", courseCode: "MUS-140", lessonId: "les-mus-1-2", lessonTitle: "1.2 Quiz: Harmonics & Dynamics", action: "completed", timestamp: "2026-12-17 11:10", durationMinutes: 9 },
  { id: "act-4", userId: "stu-sora", userName: "Sora Takahashi", courseId: "course-sys-240", courseCode: "SYS-240", lessonId: "les-sys-1-2", lessonTitle: "1.2 Assignment: Split-Brain Ledger Recovery Design", action: "submitted", timestamp: "2026-12-18 10:45", durationMinutes: 36 },
  { id: "act-5", userId: "stu-jordan", userName: "Jordan Patel", courseId: "course-prod-105", courseCode: "PROD-105", lessonId: "les-prod-1-2", lessonTitle: "1.2 Workshop: Capacity & Queue Modeling", action: "opened", timestamp: "2026-12-18 09:40", durationMinutes: 12 },
];
