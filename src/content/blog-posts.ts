/**
 * The first blog posts, written from the real celebrations on the site: every couple, venue, game
 * and review below comes from the event videos, the reviews library or the home page.
 *
 * References are resolved when the posts are created (scripts/add-blog-posts.ts):
 * - reels (and the event videos clips are cut from) by exact title,
 * - photos by file name without the extension or the storage suffix (DRZoPOqGP-P_13),
 * - reviews by the opening words of the quote.
 *
 * Text blocks are Markdown and become rich text in the admin.
 */
export type BlogBlock =
  | { type: 'prose'; markdown: string }
  | { type: 'reels'; reels: string[]; caption?: string }
  | { type: 'photos'; images: string[]; caption?: string }
  | { type: 'clips'; clips: { reel: string; start: number; length: number }[]; caption?: string }
  | { type: 'review'; quoteStartsWith: string }
  | { type: 'pullQuote'; text: string; note?: string }
  | { type: 'tip'; title?: string; body: string }
  | { type: 'booking'; heading: string; body?: string }

export type BlogPost = {
  slug: string
  title: string
  category: 'haldi' | 'sangeet' | 'games' | 'destination' | 'planning'
  excerpt: string
  metaTitle: string
  metaDescription: string
  cover: string
  coverReel?: string
  body: BlogBlock[]
}

export const blogPosts: BlogPost[] = [
  {
    slug: 'haldi-ideas-guests-remember',
    title: 'Haldi ideas your guests will talk about for years',
    category: 'haldi',
    excerpt:
      'A haldi carnival in Hampi, a sunset haldi in Goa, a sunflower haldi in Sohna. Real haldis I have hosted, and what made each one a proper dhamaal.',
    metaTitle: 'Haldi Ceremony Ideas from Real Weddings | Your Dream Anchor',
    metaDescription:
      'Haldi ideas from real weddings in Hampi, Goa, Sohna, Mumbai and Bengaluru: themes, games, entries and hosting tips from wedding anchor Akshay R Takalkar.',
    cover: 'DRZoPOqGP-P_13',
    coverReel: 'Haldi carnival — Prasheel & Vinit',
    body: [
      {
        type: 'prose',
        markdown: `Of all the functions in an Indian wedding, the haldi is my favourite to host. No heavy outfits, no fixed rituals on a timer, no stage fright. Just family, friends, a lot of yellow and a lot of noise.

But a haldi can go two ways. Either everybody applies haldi in ten minutes, takes photos and goes back to their rooms. Or it turns into *the* function everyone talks about at the reception. The difference is not the budget. It is the plan, the music and the energy in the room.

Here are some real haldis I have hosted this season, and the ideas you can borrow from each one.`,
      },
      {
        type: 'reels',
        reels: [
          'Haldi carnival — Prasheel & Vinit',
          'A sunset haldi by the sea — Yash & Sakshi',
          'Marathi Mulga, Dilli di Kudi — Vasudha & Ojas',
        ],
        caption: 'Three haldis from December 2026: Hampi, Goa and Sohna.',
      },
      {
        type: 'prose',
        markdown: `## 1. Turn the haldi into a carnival

At Prasheel and Vinit's haldi at Malligi Resort, Hampi, we went full carnival. Confetti in the air, music loud and every single guest on their feet. The trick with a carnival haldi is to keep something happening all the time, so nobody has a reason to sit down.

Eshan and Shrushti did the same thing at Shoonya Farm Retreat in Bengaluru with game stalls around the lawn. Guests moved from one stall to the next, collected haldi on the way, and the party ran late into the night.

**Borrow this:** set up two or three small game stalls around the haldi area. Ring-toss, a quick quiz or a team challenge works well. Older guests can watch and cheer, younger ones will compete like it is a final.`,
      },
      {
        type: 'pullQuote',
        text: 'Haldi mein thoda pagalpan toh banta hai!',
        note: 'A little madness is a must at a haldi.',
      },
      {
        type: 'prose',
        markdown: `## 2. Let the venue do half the work

Yash and Sakshi had their haldi at the Holiday Inn Resort in Goa with pastel arches, a haldi splash for the groom and the sun going down over the sea at the end. When your venue looks like that, you do not need to add much. You only need to time it right.

For a beach haldi, plan your timing around the sunset. Start the rituals in the afternoon, move to games and music as it cools down, and save the last song for golden hour. Those last fifteen minutes give you the best photos of the whole wedding.

Khushboo and Mahesh's haldi at Taj Cidade de Goa was another beach one. Their love had travelled continents, and a Goan haldi by the sea brought everyone onto the same dance floor. Language is never a problem at a haldi. Haldi lagao, gaana bajao, sab ek ho jaate hain.

## 3. Pick a theme that feels like you

Vasudha and Ojas called their wedding *Marathi Mulga, Dilli di Kudi*. Dilli swag met Maharashtra tadka at Botanix Nature Resort in Sohna, with sunflowers everywhere and "Tune O Rangeele" setting the mood. A theme like this gives everybody something to play with: the music, the jokes, even the team names for games.

Some other themes from my haldis:

- **Haldi above the clouds** at St. Regis, Mumbai, high above the city noise.
- **Sunshine and blessings** at Tropical Retreat, Igatpuri, with balloons and marigolds.
- **A haldi in the hills** at Le Méridien, Dehradun, for a couple who met in Mumbai.
- **A forest haldi** in Jim Corbett, Uttarakhand, with nature all around.`,
      },
      {
        type: 'reels',
        reels: [
          'Haldi above the clouds',
          'Carnival haldi — Eshan & Shrushti',
          'Sunshine & blessings',
        ],
        caption: 'Mumbai, Bengaluru and Igatpuri: three very different haldis.',
      },
      {
        type: 'clips',
        clips: [
          { reel: 'International love, Goan madness — Khushboo & Mahesh', start: 12.4, length: 4 },
          { reel: 'Haldi, but make it a full-blown celebration', start: 63, length: 5.5 },
        ],
        caption: 'Dhol, dancing and haldi everywhere: Taj Cidade de Goa and MG Magnus, Bengaluru.',
      },
      {
        type: 'prose',
        markdown: `## 4. Plan the haldi like a small show

A haldi feels free-flowing, but the best ones have a simple order behind them. This is the flow I usually suggest:

1. **A grand entry** for the bride or groom, with the family leading the way. Dhol, a fun song, or friends dancing in front.
2. **The ritual**, with close family first. This is the emotional part, so we keep the music soft and let it breathe.
3. **Games**, while everybody is already in yellow. Short, loud and easy to explain.
4. **The free-for-all**, where the dance floor opens and haldi flies everywhere.

Keep the games short. Five to seven minutes each is plenty. A haldi should feel like a party, not a quiz competition.`,
      },
      {
        type: 'tip',
        body: 'Tell your family which outfits are allowed to get ruined. Half the fun of a haldi dies when people are scared for their clothes. Once everyone knows it is okay, the real masti starts.',
      },
      {
        type: 'review',
        quoteStartsWith: 'Haldi on our cheeks',
      },
      {
        type: 'prose',
        markdown: `## 5. Do not forget the people watching

Not everybody will dance, and that is fine. Dadi and nani want a good seat, some shade and a clear view of the action. Make sure they are close enough to be part of it. Some of my favourite haldi moments are when a grandparent gets pulled into a game and wins it.

If you want more ideas for games, read my post on [wedding games that turn two families into one loud team](/blog/wedding-games-for-guests). And if your haldi is at a destination, my [destination wedding notes](/blog/destination-wedding-anchor-india) cover the venues I have worked at.`,
      },
      {
        type: 'booking',
        heading: 'Planning your haldi?',
        body: 'Tell me your date, your venue and the vibe you want. I will help you plan the flow, the games and the music so your haldi becomes the function everyone remembers.',
      },
    ],
  },
  {
    slug: 'sangeet-night-ideas',
    title: 'Sangeet night ideas to keep the dance floor full till the last song',
    category: 'sangeet',
    excerpt:
      'Family performances, surprise acts, a Sufi night under the Aravallis. How real sangeet nights in Bengaluru, Goa and Jaipur kept every guest on their feet.',
    metaTitle: 'Sangeet Night Ideas & Hosting Tips | Your Dream Anchor',
    metaDescription:
      'Sangeet night ideas from real weddings in Bengaluru, Goa and Jaipur: family performances, entries, surprise acts, Sufi nights and how an anchor keeps the floor full.',
    cover: 'DTNpIg_mJf1_10',
    coverReel: 'A sangeet the whole family owned — Sanket & Krisha',
    body: [
      {
        type: 'prose',
        markdown: `The sangeet is the night everybody waits for. Months of practice, WhatsApp groups full of dance videos, cousins fighting over who gets the front row in the performance. And then the big night comes, and it either flies or it drags.

I have hosted a lot of sangeets, and I can tell you one thing for sure: a great sangeet is not about how many performances you have. It is about the flow between them.`,
      },
      {
        type: 'reels',
        reels: [
          'A sangeet the whole family owned — Sanket & Krisha',
          'A Goa sangeet under the stars',
          'A night where love took centre stage',
        ],
        caption: 'Sangeet nights at MG Magnus, Holiday Inn Goa and Golden Amoon Resort.',
      },
      {
        type: 'prose',
        markdown: `## Let the family own the stage

At Sanket and Krisha's sangeet at MG Magnus in Bengaluru, the family performances were electric, and the dance floor stayed packed from start to finish. That only happens when the families feel the night belongs to them.

My job as the anchor is to make every performer feel like a star before they even step on stage. A small story about the chachi who practised for three weeks, a fun line about the cousins who could not agree on a song. When the crowd knows who is coming on stage, they cheer louder, and the performers dance better. Simple.

## Mix the order, not just the songs

The biggest mistake I see is putting all the slow performances together, or all the kids at the start. Instead, mix it up:

- **Open strong** with a high-energy group act, so the night starts with a bang.
- **Follow with something emotional**, like the parents' performance or a song for the couple.
- **Keep surprise acts in the middle**, where energy usually dips.
- **End with the couple**, then open the dance floor straight away.

Between performances, I keep the crowd busy with quick games and shout-outs, so there is never an awkward silence while the next group gets ready.`,
      },
      {
        type: 'pullQuote',
        text: 'Sangeet mein sabse zaroori kya hai? Ek bhi minute ka silence nahi!',
        note: 'The most important thing at a sangeet? Not one minute of silence.',
      },
      {
        type: 'prose',
        markdown: `## Make the entries count

In Goa, the sangeet was live from the beach: sparkler entries, a groomsmen act and dancing under the palms. At Golden Amoon Resort in Bengaluru, there were family performances and fireworks, and the dance floor never emptied. At Ishq Wala Love, Yash and Aaradhana walked in with a cold-pyro entry at White Petals Resort.

An entry sets the mood for the next three hours. It does not have to be expensive. A great song, the lights down for a few seconds and the right build-up on the mic can give you goosebumps.`,
      },
      {
        type: 'clips',
        clips: [
          { reel: 'Ishq Wala Love — Yash & Aaradhana', start: 15.5, length: 6 },
          { reel: 'Haldi by the sea, sangeet under the lights', start: 57.6, length: 4.8 },
        ],
        caption:
          'A cold-pyro entry at White Petals Resort, and a spotlit couple dance at the sangeet.',
      },
      {
        type: 'prose',
        markdown: `## Try a Sufi night

Not every music night needs to be a Bollywood dance-off. For Anuj and Anukriti at Alila Fort Bishangarh in Jaipur, we had a Sufi night with soulful qawwali by the Nizami Brothers and the Aravalli breeze coming through the fort. It was one of the most beautiful evenings I have hosted.

A Sufi night works well as a separate function, or as the first half of a sangeet before the DJ takes over. Older guests love it, and the younger crowd is usually surprised by how much they enjoy it.`,
      },
      {
        type: 'reels',
        reels: ['Ishq Sufiyana — Anuj & Anukriti'],
        caption: 'Ishq Sufiyana: a Sufi night at Alila Fort Bishangarh, Jaipur.',
      },
      {
        type: 'tip',
        body: 'Send your anchor the final performance list at least two days before the sangeet: names, songs, group size and who is related to whom. The more I know, the better I can introduce each act, and the smoother the night runs.',
      },
      {
        type: 'review',
        quoteStartsWith: 'Thank you so much @yourdreamanchor for hosting both our events',
      },
      {
        type: 'prose',
        markdown: `## Keep the guitar handy

Sometimes the best moment of a sangeet is not planned at all. Now and then I bring my guitar, and somewhere in the night we do a sing-along. When the whole family is singing an old Bollywood classic together, you cannot plan that kind of magic. You can only make space for it.

Planning games for the sangeet too? Here are [the wedding games my crowds love the most](/blog/wedding-games-for-guests).`,
      },
      {
        type: 'booking',
        heading: 'Want a sangeet like this?',
        body: 'Share your date, venue and performance list. I will plan the flow, the intros and the in-between moments so your floor stays full till the last song.',
      },
    ],
  },
  {
    slug: 'wedding-games-for-guests',
    title: 'Wedding games that turn two families into one loud team',
    category: 'games',
    excerpt:
      'Fastest Finger First, Guess the Bollywood Movie, The Number Rush. The games I host at haldis and sangeets, and why guests fight so hard to win them.',
    metaTitle: 'Fun Wedding Games for Guests: Haldi & Sangeet | Your Dream Anchor',
    metaDescription:
      'Wedding games your guests will love: Fastest Finger First, Guess the Bollywood Movie, The Number Rush, couple trivia and team bride vs team groom, with real videos.',
    cover: 'DLb6BlzySwy_04',
    coverReel: 'The Number Rush',
    body: [
      {
        type: 'prose',
        markdown: `Indian weddings bring together two families who sometimes meet properly for the first time. One side knows all the songs, the other side knows all the rituals, and both sides are a little shy for the first day.

Games fix that faster than anything else. Put the bride's side and the groom's side on two teams, give them something silly to win, and within five minutes everybody is shouting, laughing and high-fiving people they met yesterday.

Here are the games my crowds love the most, with real videos so you can see how they play.`,
      },
      {
        type: 'prose',
        markdown: `## Fastest Finger First

Team bride vs team groom, one table, zero chill. I ask a question, and the first person to hit the table or grab the object gets to answer. It sounds simple, but put a mama and a cousin across the same table and it becomes a battle.

We played this at Miraya Greens in Bengaluru. Watch the reel below and you will see what I mean by zero chill.`,
      },
      {
        type: 'reels',
        reels: ['Fastest Finger First', 'Guess the Bollywood movie', 'The Number Rush'],
        caption: 'Three crowd favourites, from Bengaluru and Jaipur.',
      },
      {
        type: 'prose',
        markdown: `## Guess the Bollywood Movie

I take famous Bollywood movie titles and translate them into very literal English. Guests have to shout the original name. So "The Brave-Hearted Will Take the Bride" becomes *Dilwale Dulhania Le Jayenge*, and the whole room screams it at once.

This one works for every age group. The uncles know the old classics, the cousins know the new ones, and everyone is equally loud. We played it at Shoonya Farm Retreat in Bengaluru, and the room did not stop shouting.

## The Number Rush

One giant sheet of numbers on the floor, two teams and a mad race to circle the numbers I call out, first. At Alila Fort Bishangarh in Jaipur, every single guest was in, from the kids to the grandparents.

It is fast, it is visual, and it looks fantastic in your wedding film because there is so much movement.`,
      },
      {
        type: 'review',
        quoteStartsWith: 'Bhai shb khtrnak game hai',
      },
      {
        type: 'pullQuote',
        text: 'Game shuru hote hi, rishtedaar bhi competitor ban jaate hain!',
        note: 'Once the game starts, even relatives become competitors.',
      },
      {
        type: 'prose',
        markdown: `## More games that always work

- **Team bride vs team groom.** Any challenge becomes ten times more fun when it is family against family. Keep a scoreboard for the whole wedding and announce the winner at the reception.
- **Couple trivia.** How well do the families really know the couple? Questions about the first date, the first fight and who said "I love you" first. The answers are always a surprise.
- **Ring-toss challenges.** Perfect for a haldi or a carnival setup, and easy for kids and grandparents to join.
- **Carnival game stalls.** At Ishq Wala Love, Yash and Aaradhana had game stalls all around the venue at White Petals Resort, so guests could play at their own pace.`,
      },
      {
        type: 'clips',
        clips: [
          { reel: 'Carnival haldi — Eshan & Shrushti', start: 4.6, length: 4 },
          { reel: 'Carnival haldi — Eshan & Shrushti', start: 33.6, length: 5 },
        ],
        caption:
          'Game time at Eshan and Shrushti’s carnival haldi, Shoonya Farm Retreat, Bengaluru.',
      },
      {
        type: 'prose',
        markdown: `## What makes a wedding game work

After hosting games at so many weddings, these are my rules:

1. **Explain it in one line.** If the rules need a speech, the crowd loses interest.
2. **Build it around the couple.** Use their story, their songs and their inside jokes. Every event gets games made for that couple and that crowd.
3. **Keep it short.** Stop while everybody still wants one more round.
4. **Everyone can play.** Avoid games that only the young and fit can win.
5. **Make the losers laugh too.** A good host makes sure nobody feels embarrassed. Fun for everyone, not at someone's cost.`,
      },
      {
        type: 'tip',
        body: 'Give each family member a small role, like team captain or scorekeeper. People who would never step forward on their own suddenly become the loudest in the room once they have a job.',
      },
      {
        type: 'review',
        quoteStartsWith: 'This game was very funny',
      },
      {
        type: 'booking',
        heading: 'Want games made for your wedding?',
        body: 'Tell me about the couple, the families and the functions. I will plan games your guests will fight to win.',
      },
    ],
  },
  {
    slug: 'why-hire-a-wedding-anchor',
    title: 'Do you really need a wedding anchor? What a good emcee actually does',
    category: 'planning',
    excerpt:
      'A wedding anchor is not just a voice on the mic. From the haldi to the reception, here is what an emcee does, what to share with them, and how to pick one in Mumbai or Bengaluru.',
    metaTitle: 'Why Hire a Wedding Anchor in Mumbai or Bengaluru? | Your Dream Anchor',
    metaDescription:
      'What does a wedding anchor or emcee do at a haldi, sangeet, wedding and reception? A simple guide from Akshay R Takalkar, wedding anchor in Mumbai and Bengaluru.',
    cover: 'DTVrrtZko90_01',
    coverReel: 'A happily ever after',
    body: [
      {
        type: 'prose',
        markdown: `When couples start planning, the anchor is usually low on the list. Venue, decor, photographer, food, outfits, and then somewhere at the end: "Do we need an anchor, or can my cousin handle the mic?"

Your cousin might be great. But here is what a professional wedding anchor actually does, so you can decide for yourself.

## The anchor runs the flow

Every function has a flow: who goes first, when the food opens, when the couple enters, when the dance floor starts. When nobody owns that flow, there are long gaps, people look at their phones, and the energy drops.

An anchor keeps the whole event moving. I talk to the planner, the DJ, the photographers and the family, so that everything happens at the right time and the crowd never has a dull moment.`,
      },
      {
        type: 'pullQuote',
        text: 'Mic toh bas shuruaat hai. Asli show toh crowd hai.',
        note: 'The mic is just the start. The crowd is the show.',
      },
      {
        type: 'prose',
        markdown: `## What an anchor does at each function

- **Haldi and mehendi:** sunshine, songs and silly games. I keep the energy up while the rituals happen, and turn the free time into games.
- **Sangeet:** the run of show, family performance intros, surprise acts and a floor that never empties.
- **Wedding and varmala:** graceful through the rituals, electric through the entries.
- **Reception and cocktails:** toasts, couple introductions and a polished flow for your biggest evening.
- **Games and ice-breakers:** original wedding games that turn two families into one team.
- **Live music:** a guitar, a mic and a crowd that knows every word.`,
      },
      {
        type: 'reels',
        reels: ['Tarika & Dhruv'],
        caption: 'Tarika and Dhruv’s wedding film: watch how the anchor carries the day.',
      },
      {
        type: 'reels',
        reels: ['A happily ever after', 'A mehendi in full colour'],
        caption: 'A wedding day at Shoonya Farm Retreat, Bengaluru, and a mehendi in full colour.',
      },
      {
        type: 'prose',
        markdown: `## The anchor connects two families

This is the part people do not see on paper. At most weddings, half the guests do not know the other half. A good anchor learns names, stories and inside jokes before the event, and uses them on stage. When I call out the bua who came all the way from abroad, or the friends who have known the groom since school, those people feel seen. And when people feel seen, they join in.

## The anchor handles the unexpected

The DJ's laptop crashes. The groom's entry is fifteen minutes late. It starts to rain. Something always happens at a wedding, and the anchor's job is to make sure the guests never notice. A quick game, a song, a story, anything to keep the room happy while the problem gets fixed backstage.`,
      },
      {
        type: 'review',
        quoteStartsWith: 'The best of the bestt',
      },
      {
        type: 'prose',
        markdown: `## What to share with your anchor

To plan your event well, your anchor needs a few basics. When you get in touch, share:

1. **Your date and venue**, and how many functions you are planning.
2. **An approximate guest count**, and the mix: lots of family, lots of friends, or both.
3. **The couple's story**: how you met, funny moments, nicknames.
4. **For the sangeet**, your performance list and any surprise acts.
5. **For games**, a little about both families, so games can be made around them.

## How to choose your wedding anchor

Watch their real videos, not just the edited highlights. Look at the crowd: are people laughing, dancing, joining in? Read what couples and planners say about them. And talk to them before you book. You will spend your biggest days with this person on the mic, so the vibe has to match.

You can watch my [Mumbai events](/wedding-anchor-mumbai) and [Bengaluru events](/wedding-anchor-bengaluru), or browse every film in the [Moments section](/#moments).`,
      },
      {
        type: 'photos',
        images: ['DT7TB16Emwx_01', 'DPErTR7Ei0I_01'],
        caption: 'With the couple at a reception, and under a floral mandap by the sea.',
      },
      {
        type: 'tip',
        body: 'Book your anchor once the venue and date are fixed. Wedding season dates go quickly, and an early booking gives your anchor time to plan games and scripts around your story.',
      },
      {
        type: 'review',
        quoteStartsWith: '“Our dream Anchor “',
      },
      {
        type: 'booking',
        heading: 'Is your date still open?',
        body: 'Share your date, venue and functions, and I will reply with availability and a plan.',
      },
    ],
  },
  {
    slug: 'destination-wedding-anchor-india',
    title: 'Destination weddings in India, from behind the mic',
    category: 'destination',
    excerpt:
      'Goa beaches, Jaipur forts, Hampi resorts and the forests of Jim Corbett. What I have learnt hosting destination weddings across India, venue by venue.',
    metaTitle: 'Destination Wedding Anchor in India: Goa, Jaipur & More | Your Dream Anchor',
    metaDescription:
      'Destination wedding hosting in Goa, Jaipur, Hampi, Jim Corbett, Dehradun and Sohna. Real venues, real videos and planning tips from wedding anchor Akshay R Takalkar.',
    cover: 'dest-goa',
    coverReel: 'International love, Goan madness — Khushboo & Mahesh',
    body: [
      {
        type: 'prose',
        markdown: `A destination wedding is a different kind of celebration. Everybody travels, everybody stays together for two or three days, and by the last night the families feel like one big group. As an anchor, I love that. The crowd warms up a little more with every function.

Over the years I have hosted in more than eight cities, from skyline ballrooms to palace courtyards. Here are some of the places I have celebrated, and what each one taught me.`,
      },
      {
        type: 'prose',
        markdown: `## Goa: haldi by the sea, sangeet under the stars

Goa is made for weddings. At Taj Cidade de Goa, Khushboo and Mahesh's love had travelled continents, and a Goan haldi by the sea brought everyone together, with dhol players leading the way. At the Holiday Inn Resort, we had Yash and Sakshi's sunset haldi and a sangeet live from the beach, with sparkler entries and dancing under the palms.

**What Goa teaches you:** plan around the sun and the wind. Afternoon functions get hot, and the sea breeze can play with sound. A good sound check before the guests arrive saves a lot of trouble.`,
      },
      {
        type: 'reels',
        reels: [
          'International love, Goan madness — Khushboo & Mahesh',
          'A Goa sangeet under the stars',
          'A sunset haldi by the sea — Yash & Sakshi',
        ],
        caption: 'Goa, three ways: Taj Cidade de Goa and the Holiday Inn Resort.',
      },
      {
        type: 'prose',
        markdown: `## Rajasthan: forts, palaces and a Sufi night

At Alila Fort Bishangarh near Jaipur, Anuj and Anukriti had a ring ceremony with a live acoustic entry, a Sufi night with qawwali by the Nizami Brothers, and The Number Rush game with every guest in. I have also hosted at Castle Mandawa in Shekhawati, where the whole setting feels like a film set.

**What Rajasthan teaches you:** let the place speak. In a fort, you do not need loud effects. Good lighting, the right music and a little silence at the right moment can be more powerful than any fireworks.`,
      },
      {
        type: 'photos',
        images: ['DWcBaABkd6V_01', 'DDh5NW9tFVv_01'],
        caption: 'Anantara, Jaipur, and Castle Mandawa in Rajasthan.',
      },
      {
        type: 'pullQuote',
        text: 'Jagah koi bhi ho, mehfil toh hum hi jamayenge!',
        note: 'Whatever the place, we will make the party happen.',
      },
      {
        type: 'prose',
        markdown: `## Hills and forests: Jim Corbett and Dehradun

In Jim Corbett, Uttarakhand, I hosted four celebrations surrounded by nature, beautiful people and endless laughter, including Harshita and Shrey's haldi. In Dehradun, at Le Méridien, a couple who found love in Mumbai celebrated it in the hills.

**What the hills teach you:** evenings get cold, fast. Plan the outdoor functions for the day, keep a backup space for the night, and keep the energy high so nobody runs back to their room for a jacket and never returns.`,
      },
      {
        type: 'reels',
        reels: ['Four celebrations in the forest', 'From Mumbai to the hills of Dehradun'],
        caption: 'Jim Corbett and Dehradun.',
      },
      {
        type: 'prose',
        markdown: `## Closer to home: Hampi, Sohna, Igatpuri and Pune

You do not have to fly far for a destination wedding. Some of my favourite celebrations were a short drive from the big cities:

- **Malligi Resort, Hampi**, for Prasheel and Vinit's haldi carnival with confetti in the air.
- **Botanix Nature Resort, Sohna**, near Delhi, for Vasudha and Ojas's sunflower haldi.
- **Tropical Retreat, Igatpuri**, near Mumbai, with balloons, marigolds and haldi magic.
- **Prana Resort, Pune**, for Tanya and Kaushik, a haldi full of their IIT Madras friends.

## Tips for planning a destination wedding

1. **Plan for travel days.** Guests arrive tired. Keep the first evening light, with a welcome dinner and simple ice-breakers.
2. **Use the setting in your games.** A beach, a lawn or a courtyard can become part of the game.
3. **Share the venue layout with your anchor early**, so the sound, stage and entries can be planned around it.
4. **Keep one function as a surprise.** A Sufi night, a carnival or a sing-along that guests do not expect becomes the highlight of the trip.`,
      },
      {
        type: 'tip',
        body: 'At a destination wedding, the welcome function sets the tone for the whole trip. Start the ice-breakers on night one, and by the wedding day the two families will already be cheering for each other.',
      },
      {
        type: 'review',
        quoteStartsWith: 'The most unforgettable event this was',
      },
      {
        type: 'prose',
        markdown: `Planning the functions? Read my [haldi ideas](/blog/haldi-ideas-guests-remember) and [sangeet night ideas](/blog/sangeet-night-ideas) for more inspiration from these weddings.`,
      },
      {
        type: 'booking',
        heading: 'Planning a destination wedding?',
        body: 'Share your destination, dates and functions. I travel across India, and I would love to hear what you have planned.',
      },
    ],
  },
]
