import type { LearningGoal } from '../types';

export interface ConceptEntry {
  keywords: string[];
  goal: LearningGoal;
  title: string;
  subtitle: string;
  summary: string;
  lessons: Array<{
    title: string;
    keyTakeaway: string;
    content: string;
    analogy: string;
  }>;
  flashcards: Array<{ front: string; back: string; hint: string }>;
  quiz: Array<{
    question: string;
    options: string[];
    correctIndex: number;
    explanation: string;
  }>;
}

export const OFFLINE_CONCEPT_BANK: ConceptEntry[] = [
  {
    keywords: ['binary search', 'lower bound', 'upper bound', 'bisect', 'sorted search'],
    goal: 'coding',
    title: 'Binary Search & Monotonic Search Spaces',
    subtitle: 'Halving search space in O(log n) time without off-by-one bugs',
    summary:
      'Binary Search finds a target or boundary in a monotonic (sorted) search space by checking the midpoint and discarding half the remaining range each step, achieving O(log n) time and O(1) space. Use mid = low + Math.floor((high - low) / 2) to prevent integer overflow, and understand lower_bound (first index >= target) vs upper_bound (first index > target).',
    lessons: [
      {
        title: '1. Core Mechanics & Overflow-Safe Midpoint',
        keyTakeaway: 'Discard half the search space each iteration; compute mid = low + Math.floor((high - low) / 2).',
        content:
          'Start with low = 0 and high = n - 1. While low <= high, inspect arr[mid]. If arr[mid] === target, return mid; if arr[mid] < target, set low = mid + 1 (target can only be on the right); else set high = mid - 1. In 1,000,000 sorted items, binary search needs at most 20 comparisons (log2(10^6) ≈ 20).',
        analogy:
          'Like opening a thick dictionary right in the middle: if your word comes alphabetically after the middle page, you ignore the entire first half.',
      },
      {
        title: '2. Lower Bound, Upper Bound & Rotated Arrays',
        keyTakeaway: 'Lower bound finds the first index where arr[idx] >= target; update ans = mid and shrink high = mid - 1.',
        content:
          'For duplicates or insertion positions, do not stop immediately on match: record ans = mid and move high = mid - 1 (for first occurrence) or low = mid + 1 (for last occurrence). In rotated sorted arrays like [4,5,6,7,0,1,2], at least one half [low..mid] or [mid..high] is always sorted—check which half is sorted and whether target lies inside it.',
        analogy:
          'Finding the very first train coach marked "Ladies" along a platform—even after spotting one, you keep checking left to find where that section starts.',
      },
      {
        title: '3. Binary Search on Answer (Parametric Search)',
        keyTakeaway: 'Whenever feasibility f(x) flips monotonically from False to True, binary search over the answer range [minAns..maxAns].',
        content:
          'Problems like "Koko Eating Bananas" or "Allocate Minimum Pages" have no sorted array input, yet if speed k works, any speed > k also works. Binary search over k from 1 to max(piles), running an O(n) feasibility check each step for O(n log M) total time.',
        analogy:
          'Guessing the minimum walking speed to catch a train: if 6 km/h gets you there on time, 7 km/h will too—so you narrow down the lowest speed that works.',
      },
    ],
    flashcards: [
      {
        front: 'What is the time and space complexity of iterative Binary Search?',
        back: 'O(log n) time and O(1) auxiliary space (recursive takes O(log n) call stack space).',
        hint: 'Each step halves the remaining elements.',
      },
      {
        front: 'Why write mid = low + Math.floor((high - low) / 2) instead of (low + high) / 2?',
        back: 'To prevent signed 32-bit integer overflow when low + high exceeds 2^31 - 1.',
        hint: 'Think of large indices in languages like Java/C++.',
      },
      {
        front: 'What condition allows "Binary Search on Answer"?',
        back: 'A monotonic predicate function f(x) where all values on one side are False and all on the other are True.',
        hint: 'Feasibility must not oscillate True-False-True.',
      },
      {
        front: 'In a rotated sorted array with unique elements, what invariant holds at every midpoint?',
        back: 'At least one of the two halves—[low..mid] or [mid..high]—is guaranteed to be sorted.',
        hint: 'Compare arr[low] <= arr[mid].',
      },
    ],
    quiz: [
      {
        question: 'At most how many comparisons does Binary Search need on a sorted array of 1,024 elements?',
        options: ['512', '10 to 11', '32', '100'],
        correctIndex: 1,
        explanation: '2^10 = 1,024, so halving 1,024 repeatedly finishes in at most log2(1024) + 1 = 11 comparisons.',
      },
      {
        question: 'Which expression safely avoids integer overflow when computing the midpoint?',
        options: [
          '(low * high) / 2',
          'low + Math.floor((high - low) / 2)',
          'high + low / 2',
          '(high - low) * 2',
        ],
        correctIndex: 1,
        explanation: 'Subtracting low from high keeps the intermediate value within bounds before dividing by 2.',
      },
      {
        question: 'When finding the FIRST occurrence of target in a sorted array with duplicates, what do you do when arr[mid] === target?',
        options: [
          'Immediately return mid',
          'Record ans = mid and set low = mid + 1',
          'Record ans = mid and set high = mid - 1',
          'Switch to linear scan from index 0',
        ],
        correctIndex: 2,
        explanation: 'Saving mid as a candidate and moving high = mid - 1 searches the left half for an earlier occurrence.',
      },
    ],
  },
  {
    keywords: ['dynamic programming', 'dp', 'knapsack', 'memoization', 'tabulation', 'fibonacci'],
    goal: 'coding',
    title: 'Dynamic Programming: Memoization & Tabulation',
    subtitle: 'Optimal substructure, overlapping subproblems & state transitions',
    summary:
      'Dynamic Programming (DP) optimizes recursive solutions that exhibit Overlapping Subproblems and Optimal Substructure by storing intermediate results. Top-down DP uses recursion + memoization cache; bottom-up DP fills a table iteratively in topological order and often compresses space from O(n) or O(n*W) down to O(1) or O(W).',
    lessons: [
      {
        title: '1. The Two Pillars of Dynamic Programming',
        keyTakeaway: 'DP applies only when subproblems repeat (Overlapping Subproblems) and optimal answers build from optimal sub-answers (Optimal Substructure).',
        content:
          'Divide & Conquer (like Merge Sort) splits into disjoint subproblems, so caching does not help. In contrast, naive Fibonacci fib(5) computes fib(3) twice and fib(2) three times—exponential O(2^n). Caching each state once drops complexity to O(n).',
        analogy:
          'Writing down the train fare from Station A to B once on a notepad so every trip starting through B reuses that calculation instead of recomputing it.',
      },
      {
        title: '2. State, Transition, and Base Case (FAST Framework)',
        keyTakeaway: 'Define what dp[i] represents in plain English before writing a single loop.',
        content:
          'For 0/1 Knapsack: dp[i][w] = max value using first i items with capacity w. Transition: either skip item i (dp[i-1][w]) or take it if wt[i] <= w (val[i] + dp[i-1][w - wt[i]]). Base case: dp[0][*] = 0 and dp[*][0] = 0.',
        analogy:
          'Packing a travel backpack with a 5 kg limit: for each item, decide whether leaving it behind or squeezing it in gives better value for the remaining weight.',
      },
      {
        title: '3. Space Optimization: 2D to 1D Rolling Array',
        keyTakeaway: 'In 0/1 Knapsack, iterate capacity w backwards (W down to wt[i]) in 1D DP so items are not reused twice.',
        content:
          'Because row i depends only on row i - 1, replace dp[i][w] with a 1D array dp[w]. For 0/1 Knapsack (each item used at most once), loop w from W down to wt[i]; for Unbounded Knapsack (unlimited supply), loop w forward from wt[i] to W.',
        analogy:
          'Updating a single whiteboard row from right to left so you do not accidentally overwrite the previous row values you still need.',
      },
    ],
    flashcards: [
      {
        front: 'What are the two properties required for Dynamic Programming?',
        back: 'Overlapping Subproblems and Optimal Substructure.',
        hint: 'Reuse + optimal building blocks.',
      },
      {
        front: 'How do Top-Down (Memoization) and Bottom-Up (Tabulation) differ?',
        back: 'Top-Down uses recursion + cache on demand; Bottom-Up fills a table iteratively from base cases without recursion stack overhead.',
        hint: 'Recursion vs loops.',
      },
      {
        front: 'Why must 1D 0/1 Knapsack loop capacity w in reverse (W down to wt[i])?',
        back: 'To ensure dp[w - wt[i]] still reflects the previous row (item not yet used), preventing an item from being picked multiple times.',
        hint: 'Prevent reusing the same item in one row.',
      },
    ],
    quiz: [
      {
        question: 'Which condition distinguishes Dynamic Programming from Divide & Conquer (like Merge Sort)?',
        options: [
          'DP never uses arrays',
          'DP has overlapping subproblems whose solutions are reused',
          'Divide & Conquer cannot be recursive',
          'DP always runs in O(1) space',
        ],
        correctIndex: 1,
        explanation: 'Merge Sort subarrays are disjoint, whereas DP subproblems overlap and benefit from caching.',
      },
      {
        question: 'In 1D space-optimized Unbounded Knapsack (unlimited copies of each item), how should capacity w be iterated?',
        options: [
          'From W down to wt[i]',
          'From wt[i] up to W',
          'Only even capacities',
          'Randomly',
        ],
        correctIndex: 1,
        explanation: 'Iterating forward lets updated dp[w - wt[i]] include the current item multiple times.',
      },
    ],
  },
  {
    keywords: ['sql', 'join', 'database', 'normalization', 'index', 'dbms'],
    goal: 'coding',
    title: 'SQL Joins, Indexing & Normalization',
    subtitle: 'Query correctness, B-Tree indexes & avoiding N+1 bottlenecks',
    summary:
      'Relational databases combine normalized tables using INNER, LEFT, RIGHT, and FULL OUTER JOINs. B-Tree indexes speed up WHERE, JOIN, and ORDER BY lookups from O(n) full scans to O(log n), while 1NF–3NF normalization eliminates update anomalies by ensuring every non-key column depends on "the key, the whole key, and nothing but the key."',
    lessons: [
      {
        title: '1. INNER vs LEFT JOIN & The WHERE-Filter Trap',
        keyTakeaway: 'Filtering a LEFT JOINed table in the WHERE clause silently turns it into an INNER JOIN.',
        content:
          'INNER JOIN returns only matching rows from both tables. LEFT JOIN keeps all left rows and pads unmatched right columns with NULL. If you write WHERE right_table.status = "PAID", NULL rows fail the condition and disappear—put right-table filters inside the ON clause instead.',
        analogy:
          'Checking a train passenger list (left table) against meal orders (right table): LEFT JOIN keeps every passenger even if they ordered no meal (NULL).',
      },
      {
        title: '2. B-Tree Indexes & Leftmost Prefix Rule',
        keyTakeaway: 'A composite index on (a, b, c) accelerates queries on (a), (a, b), and (a, b, c)—but NOT (b) alone.',
        content:
          'Indexes trade extra disk space and slightly slower INSERT/UPDATE/DELETE writes for dramatic read speedups. Avoid wrapping indexed columns in functions like WHERE YEAR(created_at) = 2026 because that disables index usage; use range predicates like created_at >= "2026-01-01" instead.',
        analogy:
          'A phone book sorted by (Last Name, First Name) lets you find "Patel, Aarav" or all "Patels" fast, but cannot quickly find every "Aarav" regardless of last name.',
      },
      {
        title: '3. Normalization (1NF, 2NF, 3NF)',
        keyTakeaway: '1NF = atomic values; 2NF = no partial dependency; 3NF = no transitive dependency.',
        content:
          '1NF bans comma-separated lists inside a single cell. 2NF ensures non-key attributes depend on the full composite primary key. 3NF removes transitive dependencies where non-key column A determines non-key column B (e.g., store zip_code -> city in a separate table).',
        analogy:
          'Instead of writing the station address on every single train ticket, keep the station address once in a Stations table and reference station_id.',
      },
    ],
    flashcards: [
      {
        front: 'What happens if you put a filter on the right table inside WHERE after a LEFT JOIN?',
        back: 'Unmatched NULL rows are filtered out, effectively turning the LEFT JOIN into an INNER JOIN. Put the filter in ON instead.',
        hint: 'NULL = "value" evaluates to UNKNOWN.',
      },
      {
        front: 'When can a composite index (colA, colB) be used by a query?',
        back: 'When filtering on colA alone or (colA AND colB), following the leftmost prefix rule.',
        hint: 'Think of a sorted directory.',
      },
      {
        front: 'What does Third Normal Form (3NF) eliminate?',
        back: 'Transitive dependencies, where a non-key attribute depends on another non-key attribute rather than directly on the primary key.',
        hint: 'Key -> Non-Key -> Non-Key.',
      },
    ],
    quiz: [
      {
        question: 'You have an index on (user_id, created_at). Which query CANNOT efficiently use this index via leftmost prefix?',
        options: [
          'WHERE user_id = 42',
          'WHERE user_id = 42 AND created_at > "2026-01-01"',
          'WHERE created_at > "2026-01-01"',
          'WHERE user_id = 42 ORDER BY created_at DESC',
        ],
        correctIndex: 2,
        explanation: 'Without user_id (the leftmost column), a standard B-Tree on (user_id, created_at) cannot jump straight to created_at.',
      },
      {
        question: 'Which normal form requires removing partial dependencies on part of a composite primary key?',
        options: ['1NF', '2NF', '3NF', 'Unnormalized form'],
        correctIndex: 1,
        explanation: 'Second Normal Form (2NF) requires every non-key attribute to depend on the entire composite primary key.',
      },
    ],
  },
  {
    keywords: ['photosynthesis', 'chloroplast', 'calvin cycle', 'light reaction', 'chlorophyll'],
    goal: 'exam',
    title: 'Photosynthesis: Light Reactions & Calvin Cycle',
    subtitle: 'Chloroplast structure, ATP/NADPH synthesis & Carbon Fixation',
    summary:
      'Photosynthesis converts light energy, CO2, and H2O into glucose and O2 inside chloroplasts: 6CO2 + 6H2O -> C6H12O6 + 6O2. Light-dependent reactions occur on thylakoid membranes (splitting water, releasing O2, producing ATP and NADPH), while the light-independent Calvin Cycle occurs in the stroma using RuBisCO to fix CO2 into G3P sugar.',
    lessons: [
      {
        title: '1. Light-Dependent Reactions (Thylakoid Membrane)',
        keyTakeaway: 'Water is split (photolysis) at Photosystem II, releasing O2 and generating ATP + NADPH.',
        content:
          'Chlorophyll absorbs mainly red and blue wavelengths (reflecting green). Photons excite electrons in PSII, which travel down the electron transport chain to pump H+ ions into the thylakoid lumen. ATP synthase uses this proton gradient to make ATP, and PSI reduces NADP+ into NADPH.',
        analogy:
          'Solar panels on a train roof charging two battery packs (ATP and NADPH) that power the kitchen car later.',
      },
      {
        title: '2. Calvin Cycle / Dark Reaction (Stroma)',
        keyTakeaway: 'RuBisCO fixes CO2 onto 5-carbon RuBP; 3 turns yield one net 3-carbon G3P molecule.',
        content:
          'In the stroma, the enzyme RuBisCO attaches CO2 to RuBP (carbon fixation), forming unstable 6C compounds that split into 3-PGA. ATP and NADPH reduce 3-PGA into G3P (reduction), and remaining G3P regenerates RuBP using more ATP. Note: "Dark reaction" does not require darkness—it just uses ATP/NADPH rather than photons directly.',
        analogy:
          'An assembly line in the stroma where CO2 bricks are assembled into sugar using the ATP and NADPH batteries charged in the light reaction.',
      },
      {
        title: '3. C3 vs C4 Plants & Photorespiration',
        keyTakeaway: 'C4 plants (maize, sugarcane) use PEP carboxylase and Kranz anatomy to minimize wasteful photorespiration.',
        content:
          'In hot, dry climates, stomata close to save water, causing O2 to build up inside C3 leaves; RuBisCO binds O2 instead of CO2 (photorespiration), wasting energy. C4 plants spatially separate initial CO2 capture (mesophyll cells via PEP carboxylase) from the Calvin Cycle (bundle-sheath cells).',
        analogy:
          'Using an express shuttle to concentrate passengers (CO2) directly into the main terminal (bundle-sheath) so the gatekeeper (RuBisCO) never picks the wrong person (O2).',
      },
    ],
    flashcards: [
      {
        front: 'Where do the Light Reaction and Calvin Cycle occur inside the chloroplast?',
        back: 'Light Reaction occurs in the thylakoid membranes; Calvin Cycle occurs in the stroma.',
        hint: 'Membrane sacs vs fluid interior.',
      },
      {
        front: 'Which molecule is the source of the O2 gas released during photosynthesis?',
        back: 'Water (H2O), via photolysis at Photosystem II—NOT CO2.',
        hint: 'Proven by Van Niel using 18O isotope labeling.',
      },
      {
        front: 'What is the most abundant enzyme on Earth that catalyzes CO2 fixation in the Calvin Cycle?',
        back: 'RuBisCO (Ribulose-1,5-bisphosphate carboxylase-oxygenase).',
        hint: 'Starts with RuB...',
      },
    ],
    quiz: [
      {
        question: 'In photosynthesis, oxygen gas (O2) is released directly from the splitting of:',
        options: ['Carbon dioxide (CO2)', 'Water (H2O)', 'Glucose (C6H12O6)', 'RuBP'],
        correctIndex: 1,
        explanation: 'Photolysis of water at Photosystem II supplies electrons and releases O2 as a byproduct.',
      },
      {
        question: 'Where does the Calvin Cycle take place?',
        options: ['Mitochondrial matrix', 'Thylakoid lumen', 'Chloroplast stroma', 'Cytoplasm'],
        correctIndex: 2,
        explanation: 'The Calvin Cycle uses ATP and NADPH in the fluid stroma surrounding the thylakoids.',
      },
    ],
  },
  {
    keywords: ['operating system', 'deadlock', 'mutex', 'semaphore', 'process', 'thread', 'scheduling'],
    goal: 'coding',
    title: 'OS Concurrency, Deadlocks & CPU Scheduling',
    subtitle: 'Processes vs Threads, Coffman Conditions & Synchronization',
    summary:
      'Processes have isolated virtual address spaces, whereas threads share heap/code within a process while keeping separate registers and stacks. Deadlock occurs only when all 4 Coffman conditions hold simultaneously: Mutual Exclusion, Hold and Wait, No Preemption, and Circular Wait.',
    lessons: [
      {
        title: '1. Process vs Thread & Context Switching',
        keyTakeaway: 'Threads share memory (heap, globals, open files) for fast communication; context switching processes requires flushing/switching page tables.',
        content:
          'Each process has its own PCB (Process Control Block) and virtual memory space, isolating crashes. Threads inside one process share the address space (requiring locks against race conditions) and each thread keeps its own Program Counter, registers, and stack.',
        analogy:
          'Two processes are separate houses with separate kitchens; threads are roommates sharing one kitchen while keeping their own bedrooms (stacks).',
      },
      {
        title: '2. Deadlock & The 4 Coffman Conditions',
        keyTakeaway: 'Break ANY ONE of the 4 Coffman conditions (e.g., lock ordering breaks Circular Wait) and deadlock becomes impossible.',
        content:
          'Deadlock requires: (1) Mutual Exclusion (non-shareable resource), (2) Hold & Wait (holding one lock while waiting for another), (3) No Preemption (locks cannot be forcibly taken), and (4) Circular Wait (P1 waits for P2 waits for P1). Acquiring locks in a global sorted order (Lock A before Lock B) prevents Circular Wait cleanly.',
        analogy:
          'Two trains facing each other on a single-track bridge, neither willing to back up—both wait forever.',
      },
    ],
    flashcards: [
      {
        front: 'What do threads of the same process share vs keep private?',
        back: 'Share: code, heap, globals, open file descriptors. Private: stack, registers, Program Counter (PC).',
        hint: 'Shared house, private bedroom.',
      },
      {
        front: 'Name the 4 Coffman conditions required for Deadlock.',
        back: 'Mutual Exclusion, Hold and Wait, No Preemption, and Circular Wait.',
        hint: 'All 4 must hold simultaneously.',
      },
    ],
    quiz: [
      {
        question: 'Enforcing a strict global order when acquiring locks (always lock ID 1 before ID 2) breaks which Coffman condition?',
        options: ['Mutual Exclusion', 'Circular Wait', 'No Preemption', 'CPU Burst'],
        correctIndex: 1,
        explanation: 'Global lock ordering makes a cycle of waiting threads impossible, breaking Circular Wait.',
      },
      {
        question: 'Which memory region is private to each individual thread rather than shared across the process?',
        options: ['Heap', 'Global static variables', 'Thread stack & registers', 'Code text segment'],
        correctIndex: 2,
        explanation: 'Each thread needs its own call stack and register set to track independent execution.',
      },
    ],
  },
  {
    keywords: ['percentage', 'profit', 'loss', 'discount', 'successive'],
    goal: 'aptitude',
    title: 'Percentages, Profit, Loss & Successive Change',
    subtitle: 'Fraction shortcuts & mental math for aptitude tests',
    summary:
      'Convert percentages to fractions (12.5% = 1/8, 16.67% = 1/6, 33.33% = 1/3) for instant calculation. Successive changes of a% and b% yield net change (a + b + ab/100)%. Always compute Profit/Loss % on Cost Price (CP) and Discount % on Marked Price (MP).',
    lessons: [
      {
        title: '1. Fraction-to-Percentage Table & Base Shifts',
        keyTakeaway: 'If A is 25% (1/4) more than B, then B is 1/(4+1) = 1/5 = 20% less than A.',
        content:
          'Memorize key fractions: 1/2=50%, 1/3=33.33%, 1/4=25%, 1/5=20%, 1/6=16.67%, 1/7=14.28%, 1/8=12.5%, 1/9=11.11%, 1/11=9.09%. Whenever a price increases by x/y, consumption must drop by x/(x+y) to keep expenditure constant.',
        analogy:
          'If your train ticket goes from Rs. 4 to Rs. 5 (+25% of 4), going back from 5 to 4 drops Rs. 1 out of 5 (-20%).',
      },
      {
        title: '2. Successive % Change & Profit/Loss Formula',
        keyTakeaway: 'Two equal % rise and fall (+x% then -x%) ALWAYS yields a net loss of (x^2 / 100)%.',
        content:
          'Net % = a + b + (a×b)/100. For example, +20% followed by -20% gives 20 - 20 - 400/100 = -4% (always a 4% loss!). Also remember: CP × (100 + Profit%) = MP × (100 - Discount%).',
        analogy:
          'Increasing a fare by 10% and discounting the new fare by 10% takes 10% off a bigger number, leaving you at 99% instead of 100%.',
      },
    ],
    flashcards: [
      {
        front: 'What is the net % change if a price rises by 30% and then drops by 30%?',
        back: '-9% (a net decrease of x^2/100 = 900/100 = 9%).',
        hint: 'Use a + b + ab/100.',
      },
      {
        front: 'Profit% and Discount% are calculated on which base prices respectively?',
        back: 'Profit% is calculated on Cost Price (CP); Discount% is calculated on Marked Price (MP).',
        hint: 'Cost vs tag price.',
      },
    ],
    quiz: [
      {
        question: 'If petrol price increases by 25%, by what % must a commuter cut consumption to keep spending unchanged?',
        options: ['25%', '20%', '16.67%', '15%'],
        correctIndex: 1,
        explanation: '25% = 1/4 increase -> reduction = 1/(4+1) = 1/5 = 20%.',
      },
      {
        question: 'A shopkeeper offers two successive discounts of 20% and 10%. What is the single equivalent discount?',
        options: ['30%', '28%', '25%', '32%'],
        correctIndex: 1,
        explanation: '-20 - 10 + (200/100) = -28%, so a 28% single discount.',
      },
    ],
  },
  {
    keywords: ['system design', 'caching', 'load balancer', 'redis', 'cdn', 'sharding', 'scaling'],
    goal: 'interview',
    title: 'System Design: Caching, Load Balancing & Scaling',
    subtitle: 'Read/write cache patterns, eviction & consistent hashing',
    summary:
      'Scale reads with CDNs, Read Replicas, and In-Memory Caches (Redis/Memcached) using Cache-Aside, Write-Through, or Write-Back strategies. Scale writes via Database Sharding and Consistent Hashing, while Load Balancers distribute traffic across stateless servers with health checks.',
    lessons: [
      {
        title: '1. Cache-Aside vs Write-Through vs Write-Back',
        keyTakeaway: 'Cache-Aside (Lazy Loading) is the safest default; Write-Back maximizes write throughput at the risk of data loss on crash.',
        content:
          'In Cache-Aside, the app checks Redis first; on a miss it queries the DB and populates the cache with a TTL. Write-Through updates cache and DB synchronously (consistent, higher write latency). Write-Back writes to cache first and flushes asynchronously to DB.',
        analogy:
          'Keeping your metro smart card in your shirt pocket (cache) instead of digging into your backpack (database) at every gate.',
      },
      {
        title: '2. Consistent Hashing & Cache Stampede Prevention',
        keyTakeaway: 'Consistent hashing remaps only O(K/N) keys when a cache node is added or removed.',
        content:
          'Standard hash(key) % N reshuffles almost every key when N changes. Consistent hashing places nodes and keys on a 0..2^32-1 ring using virtual nodes for balance. To prevent a "thundering herd" (cache stampede) when a hot key expires, use request coalescing (singleflight) or probabilistic early refresh.',
        analogy:
          'If one ticket counter closes, only the passengers in that specific queue shift to the next counter rather than making the whole station re-line.',
      },
    ],
    flashcards: [
      {
        front: 'What is a Cache Stampede (Thundering Herd) and how do you mitigate it?',
        back: 'Many concurrent requests miss an expired hot key and slam the DB simultaneously. Mitigate with locking/singleflight coalescing or jittered TTLs.',
        hint: 'Hot key expires at peak traffic.',
      },
      {
        front: 'Why use virtual nodes on a Consistent Hashing ring?',
        back: 'To distribute keys evenly across servers and prevent hot-spotting when nodes have uneven capacities or few servers exist.',
        hint: 'Uniform load across the ring.',
      },
    ],
    quiz: [
      {
        question: 'Which caching strategy gives the lowest write latency but risks losing un-flushed data if the cache crashes?',
        options: ['Cache-Aside', 'Write-Through', 'Write-Back (Write-Behind)', 'Read-Through'],
        correctIndex: 2,
        explanation: 'Write-Back acknowledges writes in memory immediately and persists to the database asynchronously.',
      },
      {
        question: 'What problem does Consistent Hashing solve compared to hash(key) % N?',
        options: [
          'It encrypts database passwords',
          'It minimizes key remapping when servers are added or removed',
          'It removes the need for a load balancer',
          'It converts SQL into NoSQL',
        ],
        correctIndex: 1,
        explanation: 'Only keys between the changed node and its predecessor move, keeping cache hit rates high.',
      },
    ],
  },
  {
    keywords: ['indian constitution', 'polity', 'preamble', 'parliament', 'article', 'fundamental'],
    goal: 'exam',
    title: 'Indian Polity: Preamble, Schedules & Parliament',
    subtitle: 'Key Articles, 42nd Amendment & Parliamentary Motions',
    summary:
      'The Indian Constitution blends Parliamentary Sovereignty with Judicial Review. The Preamble declares India Sovereign, Socialist, Secular, Democratic, Republic (Socialist, Secular, Integrity added by the 42nd Amendment, 1976). Key Money Bill rules reside in Article 110 (certified exclusively by the Lok Sabha Speaker).',
    lessons: [
      {
        title: '1. The Preamble & Basic Structure Doctrine',
        keyTakeaway: 'Kesavananda Bharati (1973) held that the Preamble is part of the Constitution and Parliament cannot alter its Basic Structure.',
        content:
          'Adopted on 26 November 1949 and enforced on 26 January 1950, the Preamble derives authority from "We, the People of India." Only amended once (42nd Amendment Act, 1976) to add Socialist, Secular, and Integrity.',
        analogy:
          'The Preamble is like a train route blueprint—you can upgrade coaches (amendments), but cannot change the core destination or tracks (Basic Structure).',
      },
      {
        title: '2. Money Bills (Art. 110) & Joint Sitting (Art. 108)',
        keyTakeaway: 'Rajya Sabha cannot amend or reject a Money Bill and must return it within 14 days; NO Joint Sitting is allowed for Money or Constitutional Amendment Bills.',
        content:
          'A Money Bill can only be introduced in the Lok Sabha with the President’s prior recommendation. Article 108 allows a Joint Sitting (presided over by the Lok Sabha Speaker) only for Ordinary Bills and Financial Bills (non-Money).',
        analogy:
          'Like the main budget ticket window—only the Lok Sabha Speaker signs off on whether a bill belongs in the Money Bill express lane.',
      },
    ],
    flashcards: [
      {
        front: 'Which three words were added to the Preamble by the 42nd Constitutional Amendment (1976)?',
        back: 'Socialist, Secular, and Integrity.',
        hint: 'SSI (1976).',
      },
      {
        front: 'Who decides whether a Bill is a Money Bill under Article 110, and who presides over a Joint Sitting (Art. 108)?',
        back: 'The Speaker of the Lok Sabha in both cases.',
        hint: 'Head of the Lower House.',
      },
    ],
    quiz: [
      {
        question: 'Within how many days must the Rajya Sabha return a Money Bill to the Lok Sabha?',
        options: ['7 days', '14 days', '30 days', '6 months'],
        correctIndex: 1,
        explanation: 'Under Article 109, Rajya Sabha has 14 days to return a Money Bill with recommendations.',
      },
      {
        question: 'For which type of bill is a Joint Sitting of Parliament (Article 108) NOT permitted?',
        options: [
          'Ordinary Bill',
          'Constitutional Amendment Bill (Art. 368)',
          'Private Member Ordinary Bill',
          'Financial Bill Category I',
        ],
        correctIndex: 1,
        explanation: 'Joint Sittings apply only to Ordinary/Financial bills, never to Money Bills or Constitutional Amendment Bills.',
      },
    ],
  },
];

function escapeRegex(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function hasWholeWordOrPhrase(text: string, phrase: string): boolean {
  const rx = new RegExp(`(?:^|[^a-z0-9])${escapeRegex(phrase)}(?:$|[^a-z0-9])`, 'i');
  return rx.test(text);
}

export function findConceptBankMatch(topic: string): ConceptEntry | null {
  const q = topic.toLowerCase().trim();
  if (!q) return null;

  let best: ConceptEntry | null = null;
  let bestScore = 0;

  for (const entry of OFFLINE_CONCEPT_BANK) {
    let score = 0;
    for (const kw of entry.keywords) {
      if (hasWholeWordOrPhrase(q, kw)) {
        score += kw.length * 3;
      } else if (kw.includes(' ')) {
        const words = kw.split(' ').filter((w) => w.length >= 4);
        let matchedWords = 0;
        for (const w of words) {
          if (hasWholeWordOrPhrase(q, w)) matchedWords++;
        }
        if (matchedWords >= 2 || (words.length === 1 && matchedWords === 1)) {
          score += matchedWords * 6;
        }
      }
    }
    if (score > bestScore) {
      bestScore = score;
      best = entry;
    }
  }

  return bestScore >= 6 ? best : null;
}
