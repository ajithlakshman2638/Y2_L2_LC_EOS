/* ==========================================================
   narration.js - every line Maya says, one clip id per line.
   open1 and finale come from the sheet's EOS intro / outro scripts
   (tab "L2_LC"); the story lines come from Input/L2_LC_Story.docx.
   A clip vo/<clip id>.mp3 plays if it exists; otherwise the
   browser voice reads the line.
   ========================================================== */
(function () {
  'use strict';
  var NARRATION = window.NARRATION = {
    open1: "Hey Wordsmiths! Welcome back! You’ve worked through ideas about how language is used to share meaning, shape messages, and communicate clearly. Now it’s time for the final challenge, the End of Skill Assessment, where you get to show what you’ve learned.",
    open2: "I’m Maya, the coordinator of the Community Festival. We need a communication crew to resolve team issues, guide our visitors and run the live broadcast. Will you join the crew?",
    open3: "We have three places to visit, with six tasks at each: eighteen in all. Listen to each task. When the bar is full, it’s your turn. Ready? Let’s begin.",
    ch1: "Our first stop is the Team Communication Hub. Two volunteers disagree and messages need to be sent. Complete the six tasks to collect our first crew token.",
    ch2: "Our next stop is the Visitor Information Centre. Visitors are arriving and they need a guide and clear announcements. Complete the six tasks to collect our next crew token.",
    ch3: "Our last stop is the Live Broadcast Arena. The sports event is about to begin, and you are joining the broadcast desk. Complete the six tasks to collect our final crew token.",
    m1: "Great, this stop is complete! Here is your Team Talk token. Let’s open the Visitor Information Centre.",
    m2: "Great, this stop is complete! Here is your Guide Map token. Let’s head to the Live Broadcast Arena.",
    m3: "All three stops are complete! Here is your Live Mic token. The festival showcase is ready. Let’s go live!",
    finale: "You’ve completed the End of Skill Assessment for Language and Communication. Throughout this level, you’ve explored how language works and how it can be used thoughtfully and effectively. This marks the end of this level. Take these ideas forward as you continue to read, write, speak, and share your thoughts."
  };
  var SCREENS = {
    story: ['open1', 'open2', 'open3'],
    chapter1: ['ch1'], chapter2: ['ch2'], chapter3: ['ch3'],
    milestone1: ['m1'], milestone2: ['m2'], milestone3: ['m3'],
    finale: ['finale']
  };
  var App = window.App = window.App || {};
  App.NARRATION = {}; App.NARRATION_IDS = SCREENS;
  Object.keys(SCREENS).forEach(function (k) { App.NARRATION[k] = SCREENS[k].map(function (id) { return NARRATION[id]; }); });
})();
