// The dummy details your private panel opens with the first time. Visitors never see them unless you turn a section on.
export const start = {
  brands: { show: false, title: "Previous collaborations", items: Array.from({ length: 10 }, (_, i) => ({ name: "Brand " + (i + 1), logo: "" })) },
  commercials: { show: false, title: "Commercials", text: "Your product, built into the video. The price depends on the length.",
    prices: [{ name: "45 seconds", price: "₹5,000" }, { name: "90 seconds", price: "₹8,000" }, { name: "120 seconds", price: "₹10,000" }, { name: "180 seconds", price: "₹14,000" }],
    posts: [{ link: "", views: "" }, { link: "", views: "" }, { link: "", views: "" }] },
  reels: { show: false, title: "Instagram reels",
    prices: [{ name: "Instagram reel", price: "₹4,000" }, { name: "Collab reel", price: "₹5,000" }],
    posts: [{ link: "", views: "" }, { link: "", views: "" }, { link: "", views: "" }, { link: "", views: "" }] },
  carousels: { show: false, title: "Instagram carousels and stories",
    prices: [{ name: "Instagram carousel", price: "₹2,500" }, { name: "Instagram story", price: "₹500" }],
    posts: [{ link: "", views: "" }, { link: "", views: "" }, { link: "", views: "" }, { link: "", views: "" }] },
  speaker: { show: false, title: "Speaker sessions",
    items: [
      { name: "Online session", price: "₹3,000", extra: "", text: "A live talk for your students or team on building online, content and getting started as an entrepreneur." },
      { name: "In-person session", price: "₹8,000", extra: "plus travel and stay", text: "A talk or workshop at your college or event, shaped around your theme." },
      { name: "Event reel", price: "₹2,000", extra: "added to an in-person session", text: "A short Instagram reel showing the day and what people thought of it." },
      { name: "Event video", price: "₹4,000", extra: "added to an in-person session", text: "A longer YouTube video covering the event from start to finish." },
    ] },
};
