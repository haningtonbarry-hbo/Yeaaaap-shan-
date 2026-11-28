/* ============================================================
   SHAN'S LITTLE WORLD — CONTENT CONFIG
   Edit this file only. No rebuild needed: save, refresh, done.
   ============================================================ */
window.SITE = {
  owner: "Shan",
  title: "Shan's Little World",

  /* ---------- Live wallpaper + continuous soundtrack ---------- */
  background: {
    video: "assets/video/background.mp4",     // full-page looping wallpaper (muted)
    soundtrack: "assets/audio/i-love-you.mp3", // Layer 1: "I Love You" loops all the time
    volume: 0.35                               // 0 – 1 (kept low so songs take priority)
  },

  /* ---------- Opening screen ---------- */
  opening: {
    image: "assets/img/kitty-headphones.jpg",
    imagePosition: "58% 50%",
    button: "naskia nervous😂",
    barSeconds: 2.6 // purely visual; the button works immediately
  },

  /* ---------- Layer 2: songs (one file each) ---------- */
  songs: {
    "dandelions":       { file: "assets/audio/dandelions.mp3",       title: "Dandelions",           artist: "Ruth B." },
    "more":             { file: "assets/audio/more.mp3",             title: "More",                 artist: "Kapitani" },
    "like-im-superman": { file: "assets/audio/like-im-superman.mp3", title: "Like I'm Superman",    artist: "Vybz Kartel & Sikka Rymes" },
    "my-kinda-girl":    { file: "assets/audio/my-kinda-girl.mp3",    title: "My Kinda Girl",        artist: "Christopher Martin" },
    "what-will-it-take":{ file: "assets/audio/what-will-it-take.mp3",title: "What Will It Take",    artist: "Jah Cure" },
    "its-you":          { file: "assets/audio/its-you.mp3",          title: "It's You",             artist: "Fancy Fingers ft. Njerae" },
    "she-holding-on":   { file: "assets/audio/she-holding-on.mp3",   title: "She Holding On",       artist: "" },
    "u-mi-want":        { file: "assets/audio/u-mi-want.mp3",        title: "U Mi Want",            artist: "" },
    "my-baby-u":        { file: "assets/audio/my-baby-u.mp3",        title: "My Baby U",            artist: "" },
    /* extra songs, not assigned to a cover yet — point any cover's `song` at one of these to use it */
    "desire":           { file: "assets/audio/desire.mp3",           title: "Desire",               artist: "lilmaina ft. Nikita Kering" },
    "take-my-love":     { file: "assets/audio/take-my-love.mp3",     title: "Take My Love",         artist: "" },
    "tell-me":          { file: "assets/audio/tell-me.mp3",          title: "Tell Me",              artist: "Christopher Martin" },
    "chai-ya-saa-kumi": { file: "assets/audio/chai-ya-saa-kumi.mp3", title: "Chai Ya Saa Kumi",     artist: "Ywaya Tajiri" }
  },

  /* ---------- Covers: each image -> its song ----------
     Change `song` to any key from `songs` above to re-assign.
     Every cover needs its OWN song. song:"" = "coming soon" (tap shows a small notice).
      Drop new files in assets/audio, add them to `songs`, and put the key in the cover's `song`.
     `pos` = which part of a tall image shows in the square card.            */
  covers: [
    { id: "spine",    title: "Butterflies",       desc: "Purple spine & butterflies", image: "assets/img/spine.jpg",     pos: "50% 40%", song: "dandelions" },
    { id: "scan",     title: "Scanning…",         desc: "Anatomical interface",       image: "assets/img/scan.jpg",      pos: "50% 50%", song: "more" },
    { id: "cats",     title: "Batman × Kitty",    desc: "The cutest duo",             image: "assets/img/cats.jpg",      pos: "50% 50%", song: "like-im-superman" },
    { id: "sunset",   title: "Rooftop Sunset",    desc: "Pixel city, orange sky",     image: "assets/img/sunset.jpg",    pos: "50% 50%", song: "my-kinda-girl" },
    { id: "moon-rose",title: "A Rose Under The Moon", desc: "Pixel romance",         image: "assets/img/moon-rose.jpg", pos: "50% 50%", song: "what-will-it-take" },
    { id: "starry",   title: "Stargazing",        desc: "Two of us, one sky",         image: "assets/img/starry.jpg",    pos: "40% 78%", song: "its-you" },
    { id: "skeleton", title: "Till Space Ends",   desc: "Skeletons in the stars",     image: "assets/img/skeleton.jpg",  pos: "50% 76%", song: "she-holding-on" },
    { id: "blue-pink",title: "Blue & Pink",       desc: "Neon comic couple",          image: "assets/img/blue-pink.jpg", pos: "62% 50%", song: "u-mi-want" },
    { id: "hug",      title: "I want to hug you", desc: "Featured",                   image: "assets/img/hug.jpg",       pos: "50% 41%", song: "my-baby-u" }
  ],

  featuredCover: "hug",          // big card near the top
  jumpBackIn: ["sunset","moon-rose","starry","cats","spine","skeleton","blue-pink","scan"],
  shortcuts:  ["spine","scan","cats","sunset","moon-rose","starry","skeleton","blue-pink"],

  /* ---------- Scheduled songs (EAT) ----------
     Leave empty until you decide the times. Examples:
       { song: "i-love-you", cover: "hug", at: "2026-12-01 18:00" }   // one-off, East Africa Time
       { song: "tell-me",    cover: "starry", time: "21:30" }           // every day at 21:30 EAT
     Optional: stopAfterSec: 60  (otherwise plays to the end)
     A scheduled song never cuts off a song Shan picked herself; it waits until she exits.   */
  tzOffsetHours: 3, // EAT = UTC+3
  schedule: [],

  /* ---------- Comment cards (middle of the page) ----------
     PLACEHOLDERS — replace with your exact words. Add / remove / reorder freely.
     user = name shown, text = message, likes = like count shown (optional)   */
  commentsTitle: "Remember these?",
  /* Screenshots of old texts, shown exactly as sent. shape: "pill" (one-liners) or "box" (multi-line)
     w = width on phones, align = left | right | center. Put images in assets/img. */
  comments: [
    { image: "assets/img/chat-1.png", alt: "Trust me on this one😎",                          shape: "pill", w: "88%",  align: "left" },
    { image: "assets/img/chat-2.png", alt: "Tucheze COD🤪",                                   shape: "pill", w: "72%",  align: "right" },
    { image: "assets/img/chat-3.png", alt: "😂😂😂u love me ama my muscular body?????",       shape: "box",  w: "94%",  align: "left" },
    { image: "assets/img/chat-4.png", alt: "But we jus know Saranghae bbygirl😁🫠🙃",          shape: "pill", w: "100%", align: "right" },
    { image: "assets/img/chat-5.png", alt: "Ushaikula mtura na ugali??😂😂😂",                 shape: "pill", w: "96%",  align: "left" },
    { image: "assets/img/chat-6.png", alt: "First time i realised had feeling for u is way back when we started talking.....u were kind to me, sweet,it it felt good...then time went, the bond continued growing,...uk in all my previous rlshps never felt that free with somebody but with u its like u understand me but at the same time u say u don't ....guess it's jus the lil things u do that make me fall in love with u😌...its hard to explain", shape: "box", w: "100%", align: "center" }
  ],

  /* ---------- Special reel (video 2). Too big to upload here? Host it and paste the path/URL. ---------- */
  reel: {
    title: "A little something for you",
    src: "assets/video/reel.mp4",   // upload your video with exactly this name (or paste a full https:// link)
    poster: "",     // optional thumbnail image
    aspect: "886 / 1784"
  },

  /* ---------- Final letter — each entry = one paragraph (use { lang, text } for another language). ---------- */
  letter: {
    greeting: "",
    paragraphs: [
      "Heyy uuuuhm🥹🫠 hi..I don't know what to say👀jussss knowwww I really love you shannnnn💕.....and yeah Ik that we're dating but each day it feels like i still want u more nd more......'mtu husema nini next😂😂'.....ok..uuuuhm I guess this the point i remind u how we met......ama😬..naaah... too cringe...ok uuuhm....waaah it's already 5 asubuhi..sina kitu ya kusema...I love you....byee.",
      "Wait....don't go.....not yet😂...sjamaliza😂.....peshienssssss shan peshienssss PATIENCE!!😁😁💗",
      "I always try my best to be the perfect bf for u hermosa nd I'll never change, I'll be the same barry u've always known..weird and still love u...every version of...don't care een when pple say 'ill see dust😂' ...I'm willing to take the risk and give this relationship my allu special to me and i will always care about you, u are alwaysmy favourite...in days we talk and even the days we dont talk...kisses😘😘"
    ],
    signoff: ""
  }
};
