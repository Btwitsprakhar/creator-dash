// EDIT YOUR WEBSITE TEXT HERE. Keep the quote marks and commas.
window.SITE = {
  name: "Prakhar Pandey",
  role: "Entrepreneur",
  intro: "I build for creators: one page where their numbers stay up to date on their own.",
  about: [
    "I'm an entrepreneur based in India, and I learn by building things and putting them in front of people.",
    "Right now I'm working on live media kits for creators. A creator connects their account once, and brands always see the current numbers. This website is the first one.",
  ],
  // Leave any of these as "" to hide that button.
  email: "pprakhar348@gmail.com",
  whatsapp: "919580635028",   // country code and number, digits only: "919876543210"
  instagram: "",  // username without @. Filled in by itself once the token works.

  // Instagram does not send lifetime views, so this one is typed by hand.
  // Add up the views on all your posts in the Instagram app and put the total here, such as 5400.
  // While it is null, the website shows interactions in the last 90 days instead.
  instagramLifetimeViews: null,

  // Numbers read from your Instagram. Shown only until the live ones arrive.
  saved: {
    date: "17 December 2026",
    followers: 261, engagement: 26.7, ratedPosts: 6, views90: 1695, interactions90: 163,
    gender: { M: 80.8, F: 19.2 },
    age: { "13-17": 0.8, "18-24": 58.8, "25-34": 30.9, "35-44": 6.2, "45-54": 2.9, "65+": 0.4 },
    country: { IN: 97.5, RU: 0.8, SA: 0.4, CA: 0.4, DE: 0.4, GE: 0.4 },
  },

  // YouTube engagement rate, typed by hand from YouTube Studio:
  //   (likes + comments) / views x 100
  // Example: 900 likes + 100 comments on 20000 views = 5, so type 5.
  // null hides it. The website must not work this out from YouTube's live data (YouTube's rules).
  youtubeEngagement: null,
  youtubeEngagementDate: "", // when you worked it out, such as "17 December 2026"

  // YouTube numbers, also shown only until the live ones arrive.
  // To hide YouTube, change this whole part to:  savedYouTube: null,
  // and clear the youtube handle in creators.js.
  savedYouTube: {
    name: "2raw", handle: "@2rraawww", date: "17 December 2026",
    subscribers: "3,200", views: "2,61,942", videos: "6", note: "",
  },
};
