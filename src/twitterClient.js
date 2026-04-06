const { TwitterApi } = require("twitter-api-v2");
const db = require("./db");

function getCredentials() {
  // Try database first, then env vars
  const row = db.prepare("SELECT * FROM credentials WHERE id = 1").get();

  if (row) {
    return {
      appKey: row.twitter_api_key,
      appSecret: row.twitter_api_secret,
      accessToken: row.twitter_access_token,
      accessSecret: row.twitter_access_secret,
    };
  }

  if (
    process.env.TWITTER_API_KEY &&
    process.env.TWITTER_API_SECRET &&
    process.env.TWITTER_ACCESS_TOKEN &&
    process.env.TWITTER_ACCESS_SECRET
  ) {
    return {
      appKey: process.env.TWITTER_API_KEY,
      appSecret: process.env.TWITTER_API_SECRET,
      accessToken: process.env.TWITTER_ACCESS_TOKEN,
      accessSecret: process.env.TWITTER_ACCESS_SECRET,
    };
  }

  return null;
}

function createClient() {
  const creds = getCredentials();
  if (!creds) {
    throw new Error(
      "Twitter credentials not configured. Set them via the dashboard or .env file."
    );
  }

  return new TwitterApi(creds);
}

async function postTweet(text) {
  const client = createClient();
  const rwClient = client.readWrite;
  const result = await rwClient.v2.tweet(text);
  return result.data;
}

async function verifyCredentials() {
  const client = createClient();
  const me = await client.v2.me();
  return me.data;
}

module.exports = { postTweet, verifyCredentials, getCredentials };
