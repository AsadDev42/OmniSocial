// Connect-all catalog: every platform, how it connects, what the owner must
// create (developer app / review) and which env vars hold credentials.
// Code covers everything code can; app review approval is the platform's call.
//
// Dawa sach (chunk B): dm/publish/analytics booleans native-engine coverage()
// se milte hain — test cross-check karta hai, drift ho to test fail.
//   publish=true   <=> coverage publish "native" (20; manual 3, unsupported 2)
//   dm=true        <=> coverage dmSend "native" (9)
//   analytics=true <=> coverage analytics "live" AUR follower/audience
//                      metrics asal mein ate hain. Partial wale (LinkedIn
//                      Profile, WordPress, WhatsApp, Blogger) false hain,
//                      wajah coverage analyticsNote mein hai.
"use strict";
const C = (platform, auth, review, env, dm, publish, analytics, note) =>
  ({ platform, auth, developerApp: review !== "none", appReview: review, env, dm, publish, analytics, note: note || "" });
const CONNECT_CATALOG = [
  C("Instagram","oauth_meta","meta_review",["META_APP_ID","META_APP_SECRET"],true,true,true,"Business/Creator account linked to Facebook Page."),
  C("Facebook Page","oauth_meta","meta_review",["META_APP_ID","META_APP_SECRET"],true,true,true),
  C("Facebook Group","manual","none",[],false,false,false,"Meta removed group publishing API; manual copy-post route only."),
  C("LinkedIn Profile","oauth","linkedin_review",["LINKEDIN_CLIENT_ID","LINKEDIN_CLIENT_SECRET"],false,true,false,"DM API not public. Analytics partial: profile only, no follower counts."),
  C("LinkedIn Page","oauth","linkedin_review",["LINKEDIN_CLIENT_ID","LINKEDIN_CLIENT_SECRET"],false,true,true),
  C("YouTube","oauth_google","google_verification",["GOOGLE_CLIENT_ID","GOOGLE_CLIENT_SECRET"],false,true,true),
  C("TikTok","oauth","tiktok_audit",["TIKTOK_CLIENT_KEY","TIKTOK_CLIENT_SECRET"],false,true,true,"Unaudited apps post private-only until audit passes."),
  C("X","oauth2","x_access_tiers",["X_CLIENT_ID","X_CLIENT_SECRET"],true,true,true,"DM + analytics need paid API tier."),
  C("Threads","oauth_meta","meta_review",["THREADS_APP_ID","THREADS_APP_SECRET"],false,true,true),
  C("Pinterest","oauth","pinterest_review",["PINTEREST_APP_ID","PINTEREST_APP_SECRET"],false,true,true),
  C("Snapchat","manual","none",[],false,false,false,"No public organic posting API; manual route."),
  C("WhatsApp Business","meta_api_or_qr","meta_review",["WHATSAPP_TOKEN","WHATSAPP_PHONE_NUMBER_ID"],true,true,false,"Premium automation; QR scan or Meta API. Analytics partial: number health only."),
  C("Telegram","bot_token","none",["TELEGRAM_BOT_TOKEN"],true,true,true,"Bot must be admin of channel/group."),
  C("Discord","bot_token","none",["DISCORD_BOT_TOKEN"],true,true,true,"Member/online counts via guild API."),
  C("Reddit","oauth","reddit_app",["REDDIT_CLIENT_ID","REDDIT_CLIENT_SECRET"],true,true,true,"Subscriber/karma counts."),
  C("Google Business Profile","oauth_google","google_verification",["GOOGLE_CLIENT_ID","GOOGLE_CLIENT_SECRET"],false,true,true),
  C("Bluesky","app_password","none",[],true,true,true,"App password, no developer review."),
  C("Mastodon","oauth_instance","none",[],true,true,true,"Per-instance app registration in code."),
  C("Tumblr","oauth","tumblr_app",["TUMBLR_CONSUMER_KEY","TUMBLR_CONSUMER_SECRET"],false,false,false,"Publish unsupported: OAuth 1.0a signing not in native engine yet."),
  C("WordPress","app_password","none",[],false,true,false,"Analytics partial: post count only, views need Jetpack."),
  C("Medium","manual","none",[],false,false,false,"Integration tokens closed to new apps; manual/import route."),
  C("Dev.to","api_key","none",["DEVTO_API_KEY"],false,true,true),
  C("Hashnode","api_key","none",["HASHNODE_TOKEN"],false,true,true,"Follower counts via GraphQL."),
  C("Twitch","oauth","twitch_app",["TWITCH_CLIENT_ID","TWITCH_CLIENT_SECRET"],false,false,true,"Clips/analytics; live streaming not a post."),
  C("Blogger","oauth_google","google_verification",["GOOGLE_CLIENT_ID","GOOGLE_CLIENT_SECRET"],false,true,false,"Analytics partial: post count only."),
];
/* What a workspace needs before "log in on the platform" can work: an app that only its owner can create there.
   The app shows this before anyone presses Connect. localOk: the platform accepts an http://localhost return address. */
const S = (consoleName, consoleUrl, idLabel, secretLabel, steps, review, extra = {}) =>
  Object.freeze({ consoleName, consoleUrl, idLabel, secretLabel, steps: Object.freeze(steps), review, account: '', localOk: false, ...extra });
const META = ["Meta for Developers", "https://developers.facebook.com/apps/"];
const LINKEDIN = ["LinkedIn Developers", "https://www.linkedin.com/developers/apps"];
const GOOGLE = ["Google Cloud Console", "https://console.cloud.google.com/apis/credentials"];
const TIKTOK = ["TikTok for Developers", "https://developers.tiktok.com/apps/"];
const META_REVIEW = "Until Meta approves the app in App Review, only people with a role in your Meta app can connect.";
const OAUTH_SETUP = Object.freeze({
  instagram: S(...META, "App ID", "App secret", ["Create an app of type Business and add Facebook Login.", "In Facebook Login, Settings, add the return address under Valid OAuth Redirect URIs.", "Copy the App ID and App secret from App settings, Basic."], META_REVIEW,
    { account: "A Business or Creator Instagram account linked to a Facebook Page you manage.", localOk: true }),
  "instagram-standalone": S(...META, "Instagram app ID", "Instagram app secret", ["Create an app and add the Instagram product with Instagram Login.", "In Business login settings, add the return address under OAuth redirect URIs.", "Copy the Instagram app ID and secret from that page. They differ from the App ID of the Meta app."], "Until Meta approves the app in App Review, only Instagram testers of your app can connect.",
    { account: "A Business or Creator Instagram account. No Facebook Page is needed." }),
  facebook: S(...META, "App ID", "App secret", ["Create an app of type Business and add Facebook Login.", "In Facebook Login, Settings, add the return address under Valid OAuth Redirect URIs.", "Copy the App ID and App secret from App settings, Basic."], META_REVIEW,
    { account: "A Facebook Page you manage. Personal profiles cannot be connected.", localOk: true }),
  threads: S(...META, "Threads app ID", "Threads app secret", ["Create an app with the Threads use case.", "In the Threads settings, add the return address under Redirect Callback URLs.", "Copy the Threads app ID and secret from the same page."], "Until Meta approves the app in App Review, only Threads testers of your app can connect."),
  linkedin: S(...LINKEDIN, "Client ID", "Client secret", ["Create an app and link it to a LinkedIn Page.", "Under Products, request Share on LinkedIn and Sign In with LinkedIn using OpenID Connect.", "Under Auth, add the return address and copy the Client ID and Client secret."], "Both products are usually added at once. LinkedIn decides.", { localOk: true }),
  "linkedin-page": S(...LINKEDIN, "Client ID", "Client secret", ["Create an app, link it to your LinkedIn Page and verify the link.", "Under Products, request the Community Management API.", "Under Auth, add the return address and copy the Client ID and Client secret."], "LinkedIn reviews access to the Community Management API. Connecting fails until it is granted.",
    { account: "A LinkedIn Page where you are an administrator.", localOk: true }),
  youtube: S(...GOOGLE, "Client ID", "Client secret", ["Create a project and turn on the YouTube Data API v3 and the YouTube Analytics API.", "Set up the OAuth consent screen.", "Create an OAuth client ID of type Web application, add the return address under Authorized redirect URIs, and copy the Client ID and secret."], "Until Google verifies the app, only test users you add on the consent screen can connect, and the login expires after 7 days. Uploads stay private until the app passes the YouTube API audit.", { localOk: true }),
  gbp: S(...GOOGLE, "Client ID", "Client secret", ["Request access to the Business Profile APIs with Google's form.", "When access is granted, turn on the Business Profile APIs in your project and set up the OAuth consent screen.", "Create an OAuth client ID of type Web application, add the return address under Authorized redirect URIs, and copy the Client ID and secret."], "Google must grant access to the Business Profile APIs first. Connecting fails until then.",
    { account: "A verified business location.", localOk: true }),
  tiktok: S(...TIKTOK, "Client key", "Client secret", ["Create an app and add Login Kit and the Content Posting API.", "In Login Kit, add the return address under Redirect URI.", "Copy the Client key and Client secret from the app page."], "TikTok reviews the app first. Until its audit passes, posts can only be private."),
  "tiktok-business": S("TikTok API for Business", "https://business-api.tiktok.com/portal", "App ID", "App secret", ["Register as a developer in the TikTok API for Business portal and create an app.", "Add the return address as the account holder redirect address.", "When the app is approved, copy the App ID and secret."], "TikTok approves each app by hand. Connecting fails until then.", { account: "A TikTok Business account." }),
  x: S("X Developer Portal", "https://developer.x.com/en/portal/dashboard", "OAuth 2.0 Client ID", "OAuth 2.0 Client secret", ["Create a project and an app.", "In User authentication settings, choose Read and write and Web App, and add the return address as Callback URI.", "Copy the OAuth 2.0 Client ID and Client secret from Keys and tokens. The API key is a different value."], "X bills for its API. Messages and analytics need a paid plan."),
  pinterest: S("Pinterest Developers", "https://developers.pinterest.com/apps/", "App ID", "App secret key", ["Create an app with a Pinterest business account.", "On the app page, add the return address under Redirect URIs.", "Copy the App ID and App secret key."], "Pinterest gives trial access first. Pins made with it are only visible to you until standard access is granted.", { localOk: true }),
  reddit: S("Reddit apps", "https://www.reddit.com/prefs/apps", "Client ID (under the app name)", "Secret", ["Create an app of type web app.", "Enter the return address as redirect uri.", "Copy the ID shown under the app name, and the secret."], "Reddit may ask you to request API access before a new app works.", { localOk: true }),
  tumblr: S("Tumblr apps", "https://www.tumblr.com/oauth/apps", "OAuth consumer key", "OAuth consumer secret", ["Register an application.", "Enter the return address under OAuth2 redirect URLs.", "Copy the consumer key and secret."], "No review is needed.", { localOk: true }),
  dribbble: S("Dribbble applications", "https://dribbble.com/account/applications", "Client ID", "Client secret", ["Register an application.", "Enter the return address as Callback URL.", "Copy the Client ID and secret."], "No review is needed. Uploading shots needs a Dribbble account that may upload.", { localOk: true }),
  twitch: S("Twitch Developer Console", "https://dev.twitch.tv/console/apps", "Client ID", "Client secret", ["Turn on two-factor login for your Twitch account and register an application of type Confidential.", "Add the return address under OAuth Redirect URLs.", "Copy the Client ID and create a new secret."], "No review is needed.", { localOk: true }),
  kick: S("Kick developer settings", "https://kick.com/settings/developer", "Client ID", "Client secret", ["Turn on two-factor login for your Kick account and create an app.", "Add the return address as Redirect URL.", "Copy the Client ID and Client secret."], "No review is needed.", { localOk: true }),
  whop: S("Whop developer dashboard", "https://whop.com/dashboard/developer", "App ID", "App secret", ["Create an app in your Whop dashboard.", "In the app's OAuth settings, add the return address.", "Copy the App ID and secret."], "No review is needed for your own Whop."),
  vk: S("VK ID for business", "https://id.vk.com/about/business/go", "App ID", "Protected key", ["Create a web app in VK ID.", "Add your site address and the return address as trusted redirect address.", "Copy the App ID and the protected key."], "VK may ask you to verify the business."),
  mewe: S("MeWe", "https://mewe.com", "App ID", "App key", ["Ask MeWe for partner API access. There is no public sign-up page for it.", "Give MeWe the return address.", "Enter the App ID and key MeWe sends you."], "MeWe decides who gets access. Until then, plan here and post by hand."),
});
// Onboarding ek-click sach: connectMode batata hai asal mein kitna kaam hai.
//   one_click_oauth       credentials mojood, sirf OAuth redirect/approve
//   paste_token           user apna token/app-password paste kare (ek step)
//   qr_scan_or_meta_api   WhatsApp premium: QR scan ya Meta API setup
//   developer_app_first   pehle developer app + review, ek-click NAHI hai
//   manual_route          API hi nahi, manual copy-post
function connectMode(c, credentialsPresent) {
  if (c.auth === "manual") return "manual_route";
  if (c.platform === "WhatsApp Business") return "qr_scan_or_meta_api";
  if (c.developerApp && !credentialsPresent) return "developer_app_first";
  if (["bot_token", "app_password", "api_key"].includes(c.auth)) return "paste_token";
  return "one_click_oauth";
}
function connectStatus(env = process.env) {
  return CONNECT_CATALOG.map(c => {
    const credentialsPresent = c.env.length === 0 || c.env.every(k => !!env[k]);
    const mode = connectMode(c, credentialsPresent);
    return { ...c, credentialsPresent, connectMode: mode,
      oneClick: mode === "one_click_oauth",
      oneStep: mode === "one_click_oauth" || mode === "paste_token",
      status: c.auth === "manual" ? "manual_route"
        : credentialsPresent ? "ready_to_connect" : "needs_developer_app_credentials" };
  });
}
module.exports = { CONNECT_CATALOG, OAUTH_SETUP, connectStatus, connectMode };
