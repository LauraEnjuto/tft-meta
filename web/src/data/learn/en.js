/** "Learn to play" lessons in English. Same structure and ids as es.js. */
export default [
    {
        id: 'basics', group: 'start', icon: 'DA_ClearMind', title: 'What is TFT?',
        intro: 'A strategy game for 8 players where you buy champions, place them on a board and they fight on their own.',
        blocks: [
            { p: 'In **Teamfight Tactics** you play against 7 other players. Every round you buy champions from a shop, place them on your board and, when combat starts, **they fight on their own**: you control nothing during the fight. Your job is to build the best team you can before each combat.' },
            { p: 'Everyone starts with **100 health**. Each time you lose a combat, you lose health. The last player alive wins, but in ranked games **finishing in the top 4 already counts as a good game** (you gain points).' },
            { list: [
                '**Champions**: the pieces you buy. They cost 1 to 5 gold; expensive ones are stronger.',
                '**Traits**: every champion belongs to several groups. Field several from the same group and they all get a bonus.',
                '**Items**: you give them to your champions to make them stronger.',
                '**Gold**: you earn it every round and spend it on champions, levels or refreshing the shop.'
            ] },
            { tip: 'Don\'t try to learn everything in your first game. Pick **one comp** from the tier list, try to build it and notice what goes wrong. That\'s how even the best players learn.' }
        ]
    },
    {
        id: 'champions', group: 'start', icon: 'DA_KDA19_StarPower', title: 'Champions and stars',
        intro: 'With 3 identical copies, a champion goes up a star and becomes much stronger.',
        blocks: [
            { p: 'If you buy **3 copies of the same champion**, they merge into a **2-star** version with more health and damage. With 3 two-star copies (9 in total) you get a **3-star**, which is far stronger. With 27 copies there are even **4-star** champions (see "3 and 4 stars").' },
            { widget: 'starup' },
            { list: [
                'A **2-star 1-cost** is often stronger than a **1-star 2-cost**.',
                'Champions you already own **light up in the shop** when they show up again.',
                'The bench (bottom) holds champions that aren\'t playing. Use it to collect copies.',
                'There is a limited number of copies of each champion for all 8 players. If someone else wants the same one, you take copies from each other.'
            ] },
            { table: { head: ['Cost', 'Copies of each champion in the pool'], rows: [['1 gold', '30'], ['2 gold', '25'], ['3 gold', '18'], ['4 gold', '10'], ['5 gold', '9']] } },
            { p: '**New this set (Set 19)**: some champions are **locked** at the start and show up in the shop once you meet a condition (for example, "2-star Annie holding 1 item" unlocks Tibbers). On this site the condition is on each champion\'s page, marked with a padlock.' },
            { tip: 'If your comp relies on cheap 3-star champions ("reroll"), stay at a low level and spend gold refreshing the shop. If it relies on expensive champions, level up.' }
        ]
    },
    {
        id: 'traits', group: 'start', icon: 'DA_WeStickTogether', title: 'Traits and synergies',
        intro: 'Grouping champions that share traits is the key to a good team.',
        blocks: [
            { p: 'Every champion has **2 or 3 traits** (for example, a band like K/DA and a class like Bodyguard). On the left of the screen you see the traits on your board and how many champions you have of each.' },
            { list: [
                'Traits turn on at a number of champions (2, 4, 6…). Each step gives a bigger bonus.',
                'The colours show the level: **bronze**, **silver**, **gold** and **prismatic**.',
                'Only champions **on the board** count, not the bench, and each different champion counts once.',
                '**Emblems** are items that give an extra trait to the champion holding them.'
            ] },
            { p: 'A **synergy** is when several traits support each other: for example, tanks in front that protect and a champion dealing lots of damage behind. Here is a real comp from our tier list:' },
            { widget: 'traitExample' },
            { tip: 'A comp usually has **one carry** (deals the damage and holds the best items), **tanks** in front, and champions that turn traits on. You don\'t need every trait active: a few well-activated traits are better.' }
        ]
    },
    {
        id: 'items', group: 'start', icon: 'DA_ComponentQuest', title: 'Items',
        intro: 'Two components make a full item. Items are the biggest source of power in a game.',
        blocks: [
            { p: 'Monsters and the carousel give you **components** (sword, bow, rod…). Put **two components** on a champion and they combine into a **completed item**. Each champion can hold **3 items**.' },
            { list: [
                'Right-click an item in game to see what it becomes with each component.',
                'The **Items** page of this site has the full recipe table.',
                '**Carries** want damage items; **tanks** want health and resistance items.',
                'If you make a mistake, monster rounds often drop **removers** to take items off.'
            ] },
            { warn: 'Classic beginner mistake: **holding components** waiting for the perfect item. An "okay" item now saves you lots of health. If you have 4 or more components on the bench, combine them.' },
            { tip: 'Use the **What to play?** tab on this site: tick the components you got and it tells you which comps use them best.' }
        ]
    },
    {
        id: 'economy', group: 'start', icon: 'DA_GoldDestiny', title: 'Economy: gold',
        intro: 'Managing gold well is what most separates a new player from a good one.',
        blocks: [
            { p: 'Every round you earn gold in four ways:' },
            { list: [
                '**Base income**: 5 gold per round (a little less in the first rounds).',
                '**Interest**: 1 extra gold for every 10 you have saved, up to **5 at 50 gold**.',
                '**Streaks**: winning or losing several rounds in a row gives extra gold (+1 to +3).',
                '**Winning the combat**: 1 extra gold.'
            ] },
            { widget: 'interest' },
            { table: { head: ['Streak (winning or losing)', 'Extra gold'], rows: [['2 to 4 in a row', '+1'], ['5 in a row', '+2'], ['6 or more', '+3']] } },
            { p: 'That\'s why good players try to **reach 50 gold** and only spend what is above it. With 50 saved you earn 5 interest every round: like getting a free champion every round.' },
            { list: [
                '**Refreshing the shop (roll)** costs 2 gold and shows 5 new champions.',
                '**Buying experience** costs 4 gold and gives 4 experience points.',
                '**Selling** a champion gives back its cost (2 and 3-star ones, a bit less than you paid).'
            ] },
            { warn: 'The most common mistake: **refreshing the shop with no goal**. Before spending, think about which champion you want. If you don\'t know, save the gold.' },
            { tip: 'If your health is low, **spend all your gold** to get stronger: gold is worthless if you\'re eliminated.' }
        ]
    },
    {
        id: 'first-game', group: 'start', icon: 'DA_KickStart', title: 'Your first game',
        intro: 'Pick one of these comps and keep this page open next to you while you play.',
        blocks: [
            { p: 'The game goes by **stages**: round "3-2" is the second one of stage 3. This is what to do in each. It\'s fine if it isn\'t perfect: the first game is for learning.' },
            { widget: 'firstGame' },
            { tip: 'Don\'t stress about augments: if in doubt, pick one that gives **gold or items**. And if you see a strange word, it is in the **Dictionary**.' }
        ]
    },
    {
        id: 'glossary', group: 'basics', icon: 'DA_MagicRoll', title: 'Player\'s dictionary',
        intro: 'The words you will hear all the time. You don\'t need to learn them: come back when you don\'t understand one.',
        blocks: [
            { glossary: [
                ['Carry', 'The champion that deals the damage. It holds the best items.'],
                ['Tank (frontline)', 'The ones in front, who take the hits.'],
                ['Comp', 'Composition: the team you want to build.'],
                ['Meta', 'What works best in the current patch. It is what you see in the tier list.'],
                ['Roll', 'Paying 2 gold to change the shop.'],
                ['Roll down', 'Spending almost all your gold at once refreshing the shop.'],
                ['Reroll', 'A comp of cheap 3-star champions: you stay at a low level and keep refreshing.'],
                ['Hit', 'Finding the champion you were looking for.'],
                ['Highroll / lowroll', 'Getting very lucky / very unlucky.'],
                ['Econ', 'Economy: saving gold to earn interest.'],
                ['Streak', 'Several wins or losses in a row. It gives extra gold.'],
                ['Pool', 'The stock of copies of each champion, shared by all players.'],
                ['Contest', 'Going for the same champions as another player.'],
                ['Hold', 'Keeping copies on your bench, sometimes just so an enemy can\'t have them.'],
                ['Bench', 'The bottom row, with the champions that aren\'t fighting.'],
                ['Slam', 'Making an item right now, even if it isn\'t the perfect one, to be strong early.'],
                ['BiS', '"Best in slot": a champion\'s 3 ideal items.'],
                ['Emblem', 'An item that gives its holder an extra trait.'],
                ['Flex', 'Playing what you are given instead of always forcing the same comp.'],
                ['Pivot', 'Switching to another comp mid-game.'],
                ['Scout', 'Looking at other players\' boards.'],
                ['Wincon', 'Win condition: what you plan to win with.'],
                ['Top 4', 'Finishing in the first 4 places. It already counts as a good game.']
            ] }
        ]
    },
    {
        id: 'stages', group: 'basics', icon: 'DA_Expedition', title: 'How a game goes',
        intro: 'A game is split into stages and each stage into rounds. Knowing what comes next gives you a big edge.',
        blocks: [
            { p: 'Rounds are named **stage-round**: "2-1" is the first round of stage 2. A game usually lasts 30 to 40 minutes.' },
            { widget: 'stages' },
            { list: [
                '**Stage 1 (1-1 to 1-4)**: you fight monsters (minions). They drop items and gold. It\'s a warm-up.',
                '**Player rounds**: from stage 2 you face other players. If you lose, you lose health.',
                '**Carousel (x-4)**: everyone picks a free champion holding an item. Players with less health pick first.',
                '**Monsters (x-7)**: each stage ends with a monster round that drops loot.',
                '**Augments (2-1, 3-2 and 4-2)**: you pick one of three upgrades that lasts the whole game.'
            ] },
            { tip: 'On the carousel, a **good component** (the item the champion holds) is usually better than the champion itself. Items are what give the most power early on.' }
        ]
    },
    {
        id: 'levels', group: 'basics', icon: 'DA_LevelUp', title: 'Levels and the shop',
        intro: 'Your level decides how many champions fit on the board and which champions show up in the shop.',
        blocks: [
            { p: 'At **level 6** you can field 6 champions; at level 8, 8. You get 2 experience per round and can buy more (4 gold = 4 experience).' },
            { p: 'Most important: **the higher your level, the more likely you are to see expensive champions** in the shop. Pick a level to see the odds:' },
            { widget: 'odds' },
            { p: 'A common levelling pace to start with:' },
            { table: { head: ['Round', 'Level', 'What to do'], rows: [
                ['2-1', '4', 'Level up as stage 2 starts'],
                ['2-5', '5', 'Level up if it doesn\'t cost you interest'],
                ['3-2', '6', 'Classic moment to roll a little and stabilise'],
                ['4-1', '7', 'Level up and look for 3-cost champions'],
                ['4-2 / 4-5', '8', 'The big moment: roll for your 4-cost champions'],
                ['5-1 or later', '9', 'If you have health and gold, look for 5-costs']
            ] } },
            { tip: 'To find a **4-cost**, the best level is **8**. For a **3-cost**, 7. For a **1 or 2-cost** at 3 stars, stay at 5 or 6.' }
        ]
    },
    {
        id: 'augments', group: 'basics', icon: 'DA_AugmentedPower', title: 'Augments',
        intro: 'Three times a game you pick a powerful upgrade from three options.',
        blocks: [
            { p: 'On rounds **2-1, 3-2 and 4-2** you are offered 3 **augments**. They can give gold, items, champions or bonuses for your whole team. You can refresh the options a limited number of times.' },
            { list: [
                '**Silver, gold and prismatic** show how strong the augment is.',
                'Early in the game, **economy** augments (gold, items) are usually safe.',
                'Later, pick the ones that **fit your comp** (for example, an emblem for your main trait).',
                '**This set** has **Prismatic Tour** augments: they give you champions from a band and a quest that pays a big reward if you complete it.'
            ] },
            { tip: 'The **Augments** tab of this site shows which comps each augment fits.' }
        ]
    },
    {
        id: 'positioning', group: 'basics', icon: 'DA_HoldTheLine', title: 'Positioning: where everyone goes',
        intro: 'The same team can win or lose depending on where you place it. It is free and only takes a few seconds.',
        blocks: [
            { p: 'Your board has 4 rows. The top one is the one that meets the enemy. Try the three cases:' },
            { widget: 'positioning' },
            { list: [
                '**Tanks**: in front. Champions attack whatever is closest, so tanks get hit first.',
                '**Ranged carry**: last row, in a corner.',
                '**Melee carry**: second row, right behind a tank, so it doesn\'t take the first hits.',
                '**Supports**: near the carry if they shield or heal.'
            ] },
            { tip: 'From stage 4 on, before each fight look at **where your next enemy has their carry** and move yours. Very few beginners do it, and it wins games.' }
        ]
    },
    {
        id: 'plan', group: 'basics', icon: 'DA_CarveAPath', title: 'Your game plan',
        intro: 'A simple way to play your first games, step by step.',
        blocks: [
            { steps: [
                '**Before starting**: look at the tier list and pick 2 or 3 comps you like. Note their carry and their items.',
                '**Stage 1**: buy champions that make pairs and put items on whoever uses them.',
                '**Stage 2**: buy strong champions even if they aren\'t in your comp. Save gold towards 50.',
                '**Stage 3**: look at the items and champions you got and pick the comp that fits best.',
                '**Stage 4**: go to level 8 and roll to build your final comp.',
                '**Stage 5 onwards**: improve your team (more stars, level 9) and tweak positioning.'
            ] },
            { p: '**Basic positioning**: **tanks in front** (first row), **carries in the back** in a corner, protected. If an opponent has assassins that jump to your back row, move your carry.' },
            { tip: 'Clicking a comp in the tier list opens it with positioning, items and champions. Use it as a cheat sheet during the game.' }
        ]
    },
    {
        id: 'mistakes', group: 'basics', icon: 'DA_ClutteredMind', title: 'Common mistakes',
        intro: 'The mistakes that cost the most health and gold when starting, and how to avoid them.',
        blocks: [
            { list: [
                '**Rolling with no goal**: you spend gold and don\'t improve. Look for specific champions.',
                '**Not reaching 50 gold**: you lose a lot of interest over the game.',
                '**Holding components**: an item now is worth more than the perfect item 5 rounds later.',
                '**Spreading items**: put the good ones on your carry; one champion with 3 items beats three with 1.',
                '**Activating traits just because**: 3 well-activated traits beat 6 half-done ones.',
                '**Forgetting to place new champions**: always check your board before combat starts.',
                '**Dying with gold**: if your health is low, spend it all.'
            ] },
            { tip: 'After each game, think of **one single thing** you would do differently. Improving bit by bit works better than trying to fix everything at once.' }
        ]
    },
    {
        id: 'high-stars', group: 'basics', icon: 'DA_StarOfTheShow', title: '3 and 4 stars: winning the game',
        intro: 'Some champions decide the game on their own at 3 or 4 stars. Getting one is a way to win in itself.',
        blocks: [
            { p: 'Not all 3-star champions are equal: **the more expensive the champion, the more of a monster it is**.', stat: 'This is what happens in the Diamond+ Solo Q games this site analyses:' },
            { stat: true, table: { head: ['If you end with…', 'You finish 1st', 'You finish top 4', 'How often you see it'], rows: [
                ['3-star 1 or 2-cost', '16-19%', '53%', 'Very often'],
                ['3-star 3-cost', '17%', '59%', 'Often'],
                ['3-star 4-cost', '90%', '99%', 'Fewer than 1 in 100 boards'],
                ['3-star 5-cost', '97%', '100%', '1 in 2,000 boards']
            ] } },
            { list: [
                '**3-star 4-cost**: extremely powerful, and often your **win condition**. You need 9 of the 10 copies that exist, so it only works if almost nobody else plays that champion.',
                '**3-star 5-cost**: you have basically won. It is incredibly hard: you need **all 9 copies** in the game (or duplicators).',
                '**4 stars**: yes, they exist. They take three 3-star copies, which means **27 copies** of the same champion. It is usually a 1 or 2-cost.'
            ] },
            { p: '**When should you go for a 3-star 4-cost?** When you already have 6 or 7 copies, you are level 8 or 9, you have gold to spare and nobody else is holding it. Check enemy boards and benches before you spend (the next lesson explains why).' },
            { p: '**How to reach 4 stars.** Buying from the shop alone, it is nearly impossible. What makes it possible are the augments that give you copies of the same champion. The first two are the most direct:' },
            { augments: [
                { id: 'DA_WorththeWait', note: 'A random 1-cost and **another copy every round** for the rest of the game.' },
                { id: 'DA_WorththeWaitII', note: 'The same with a **2-cost**, and you start with 2 copies.' },
                { id: 'DA_StarOfTheShow', note: 'A 2-star 1-cost and, on 3-1, **6 more copies**: that is a 3-star already.' },
                { id: 'DA_DoubleTrouble', note: 'Every time you 3-star a champion, you get **a 2-star copy**.' },
                { id: 'DA_CaretakersAlly', note: 'A 2-cost and **another copy each time you level up**. It helps, but is not enough alone.' },
                { id: 'DA_Cloning', note: 'A copy of a **random** champion on your board after each player combat.' }
            ] },
            { p: '**The other way is K/DA**: if you reach its prismatic tier, **all your K/DA champions go up to 4 stars**, including the 4 and 5-costs.' },
            { tip: 'With "Worth the Wait", **never sell copies** and also buy the ones that show up in the shop. Give that champion items and build the team around it.', stat: 'The few Solo Q players who end with a 4-star 1 or 2-cost win almost half the time.' },
            { tip: 'It is easier in **Double Up**: your partner can send you copies with the cannon.', stat: 'A 3-star 4-cost shows up on about 5 in 100 boards, and that pair wins 73% of the time.' },
            { warn: 'Don\'t chase it blindly. If you spend all your gold looking for the last copy and it never comes, you are left with a weak team. Secure a strong 2-star board first.' }
        ]
    },
    {
        id: 'contest', group: 'basics', icon: 'DA_Pilfer', title: 'Contesting: fighting for copies',
        intro: 'All 8 players buy from the same stock of champions (the "pool"). If someone else holds your copies, you won\'t see them.',
        blocks: [
            { p: '**Contesting** means going for the same champions as another player. A 3-star takes 9 copies, so this is what is left for you once an enemy already has it:' },
            { table: { head: ['Cost', 'Total copies', 'Left if an enemy has it at 3★', 'Can you do it too?'], rows: [
                ['1', '30', '21', 'Possible, but it will cost you far more gold'],
                ['2', '25', '16', 'Hard'],
                ['3', '18', '9', 'Nearly impossible: you need every copy left'],
                ['4', '10', '1', 'No'],
                ['5', '9', '0', 'No']
            ] } },
            { p: '**If someone is already playing your reroll comp, it is usually not worth contesting.** Every copy they hold is one less in your shop, and other players pick up a few as well. **Duplicators** help, but they are rare: don\'t count on them.' },
            { list: [
                '**Check enemy boards and benches** in stage 2 and early stage 3, before you commit.',
                'If someone else is ahead (more copies or more gold), **change your plan** as soon as you can.',
                'If you are clearly ahead, keep going: the problem is theirs.'
            ] },
            { p: '**If you are after a 3-star 4-cost and others hold copies, let it go.** There are 10 copies and you need 9: if the enemies have **2 or more** between them, you can\'t finish it. If they are sitting on the bench and won\'t be sold, sell your spare ones and use that gold to improve the rest of your team. Keep your 2-star version if you are using it.' },
            { p: '**And do the same to them.** If an enemy has 6 or more copies of a 4-cost, buy the ones you see and keep them on your bench:' },
            { list: [
                '**4-cost**: holding **2 copies** already stops the 3-star.',
                '**5-cost**: **1 copy** is enough.',
                '**1 to 3-cost**: usually not worth it, you would have to hold too many.',
                'It is cheap: a 1-star champion sells for what you paid. You only lose the bench slot and maybe some interest.'
            ] },
            { warn: 'When you **sell** a champion its copies go back to the pool, and so do those of an eliminated player. Don\'t let go of the ones you are holding until that enemy is out or stops looking for them.' },
            { tip: 'In the last rounds, take a few seconds to look at the benches. Stopping an enemy 3-star 4-cost can win you the game.', stat: 'Whoever gets one wins 90% of the time.' }
        ]
    },
    {
        id: 'du-basics', group: 'double', icon: 'DA_DuoQueue', title: 'Double Up: the basics',
        intro: 'The duo mode: 4 teams of 2 players, sharing a single health bar.',
        blocks: [
            { p: 'In **Double Up** 8 players play in **4 pairs**. Each has their own board, but **health is shared**: if either of you loses a combat, the team loses health. You never fight your partner.' },
            { list: [
                '**Shared health**: the first time your team would reach 0, it stays on **1 health**. The next loss knocks you out.',
                '**Ranked**: finishing **1st or 2nd** (out of 4 teams) never loses points.',
                '**Surrender**: only as a team, after 10 minutes.'
            ] },
            { table: { head: ['Stage', '2', '3', '4', '5', '6', '7'], rows: [['Base damage for a loss', '3', '5', '7', '10', '12', '17']] } },
            { tip: 'Since health is shared, **losing early hurts twice as much**. Try to make sure at least one of you wins their fights in stages 2 and 3.' }
        ]
    },
    {
        id: 'du-cannon', group: 'double', icon: 'DA_BirthdayPresent', title: 'The cannon and gifts',
        intro: 'How to send champions and items to your partner.',
        blocks: [
            { p: 'The **Teamwork Cannon** takes the ninth slot of your bench and works from round 1-3. It does two things:' },
            { widget: 'cannon' },
            { list: [
                '**Send champions**: **1-star** only. Then the cannon reloads: **2 rounds** after a 1-cost, **3 rounds** after a 2 or 3-cost, and **5 rounds** after a 4 or 5-cost.',
                '**Trade items**: one for one and of the same kind: **component for component** or **completed item for completed item**. Trades have no limit and no cooldown, even while the cannon reloads.'
            ] },
            { p: '**Assist Armory**: on round 3 of stages 3 to 7 one of you gets an armory to gift to your partner, and the other gets one on round 6. It offers gold or components, and the second one each stage can hold completed items or emblems. **Gifting costs nothing**, so always use it.' },
            { warn: 'In Double Up **monsters drop fewer components**, because you can trade them. A spare component is a bargaining chip for your partner.' },
            { tip: 'Send a champion when it **completes a 2-star pair** on your partner\'s board. Sending spare champions for no reason locks the cannon when you\'ll need it most.' }
        ]
    },
    {
        id: 'du-help', group: 'double', icon: 'DA_TwinGuardians', title: 'Reinforcements and augments',
        intro: 'How to help your partner during combat, and what happens with augments.',
        blocks: [
            { p: '**Reinforcements**: if you win your combat at least **3 seconds before** your partner, your surviving champions **jump to their board** and help them win theirs. They never arrive in the first 11 seconds of combat.' },
            { list: [
                'They arrive with the health they had left, their items and their bonuses.',
                'They don\'t count for the traits on your partner\'s board, and their mana starts from zero.',
                'They help win, but deal no extra damage to the enemy player.'
            ] },
            { p: '**Augments in Double Up**: each of you picks **your own augments**, on the same rounds as a normal game. Augments that say "your team" affect **your champions**, not your partner\'s. What you do share is health, the items you trade through the cannon and the help of reinforcements.' },
            { tip: 'If one of you wins very fast, that player should make their team **as strong as possible early** so their reinforcements arrive in time to help the other.' }
        ]
    },
    {
        id: 'du-strategy', group: 'double', icon: 'DA_IonicSpark19_OurHeartsAligned', title: 'Playing as a pair',
        intro: 'Tips to play as a real team.',
        blocks: [
            { steps: [
                '**Before starting**: pick comps with **different carries** that use **different items** (one attack damage and one ability power, for example). That way you don\'t take each other\'s champions and your spare items help the other.',
                '**On 2-1**: look at both of your components and agree what each will pass to the other.',
                '**Stage 2**: decide **who sets the pace**. Whoever wins faster spends to keep winning; the other saves and builds their comp calmly.',
                '**Don\'t both roll at once**: if you both run out of gold on the same turn, there\'s nothing left for the next power spike.',
                '**On 1 health**: the next loss knocks you out, so both of you spend all your gold.'
            ] },
            { tip: '**Talk all the time**: "I need a bow", "looking for Jinx", "rolling now". In Double Up communication is worth as much as skill. Use this site\'s **Double Up** tier list, because the comps that work differ from normal games.' }
        ]
    },
    {
        id: 'sources', group: 'double', icon: 'DA_KnowledgeDownload', title: 'Sources',
        intro: 'Where this guide comes from, in case you want to learn more.',
        blocks: [
            { list: [
                'MetaTFT beginner\'s guide (economy, items and common mistakes).',
                'Economy and levelling guides from Mobalytics and esports.gg.',
                'Double Up rules from Riot\'s patch notes and support page, collected by SenseOS and TFTSense.',
                'Set 19 shop odds and copies, from SeeMeta.',
                'To keep learning, streams by creators like **Frodan** are highly recommended for beginners.'
            ] },
            { stat: true, p: 'Win rates with 3 and 4 stars come from EUW games collected by this site (December 2026).' },
            { warn: 'Riot changes numbers every patch. If anything in this guide doesn\'t match the game, the game wins.' }
        ]
    }
]
