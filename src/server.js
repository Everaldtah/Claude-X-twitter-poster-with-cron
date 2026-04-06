require("dotenv").config();
const express = require("express");
const session = require("express-session");
const path = require("path");
const db = require("./db");
const { verifyCredentials, getCredentials } = require("./twitterClient");
const { analyzeTrendsAndGenerateTweets } = require("./trendAnalyzer");
const { postTweet } = require("./twitterClient");

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(
  session({
    secret: process.env.SESSION_SECRET || "twitter-bot-secret-change-me",
    resave: false,
    saveUninitialized: false,
    cookie: { maxAge: 24 * 60 * 60 * 1000 },
  })
);
app.use(express.static(path.join(__dirname, "..", "public")));

// --- API Routes ---

// Get credential status
app.get("/api/status", async (req, res) => {
  const creds = getCredentials();
  if (!creds) {
    return res.json({ configured: false });
  }

  try {
    const user = await verifyCredentials();
    res.json({
      configured: true,
      verified: true,
      username: user.username,
      name: user.name,
    });
  } catch (err) {
    res.json({ configured: true, verified: false, error: err.message });
  }
});

// Save credentials
app.post("/api/credentials", async (req, res) => {
  const { apiKey, apiSecret, accessToken, accessSecret } = req.body;

  if (!apiKey || !apiSecret || !accessToken || !accessSecret) {
    return res.status(400).json({ error: "All fields are required" });
  }

  try {
    db.prepare(
      `INSERT INTO credentials (id, twitter_api_key, twitter_api_secret, twitter_access_token, twitter_access_secret, updated_at)
       VALUES (1, ?, ?, ?, ?, CURRENT_TIMESTAMP)
       ON CONFLICT(id) DO UPDATE SET
         twitter_api_key = excluded.twitter_api_key,
         twitter_api_secret = excluded.twitter_api_secret,
         twitter_access_token = excluded.twitter_access_token,
         twitter_access_secret = excluded.twitter_access_secret,
         updated_at = CURRENT_TIMESTAMP`
    ).run(apiKey, apiSecret, accessToken, accessSecret);

    // Verify the credentials work
    const user = await verifyCredentials();

    res.json({
      success: true,
      username: user.username,
      name: user.name,
    });
  } catch (err) {
    res.status(400).json({ error: `Credential verification failed: ${err.message}` });
  }
});

// Disconnect / remove credentials
app.delete("/api/credentials", (req, res) => {
  db.prepare("DELETE FROM credentials WHERE id = 1").run();
  res.json({ success: true });
});

// Get tweet history
app.get("/api/tweets", (req, res) => {
  const limit = parseInt(req.query.limit) || 50;
  const offset = parseInt(req.query.offset) || 0;
  const tweets = db
    .prepare(
      "SELECT * FROM tweets ORDER BY created_at DESC LIMIT ? OFFSET ?"
    )
    .all(limit, offset);
  const total = db.prepare("SELECT COUNT(*) as count FROM tweets").get().count;
  res.json({ tweets, total });
});

// Get dashboard stats
app.get("/api/stats", (req, res) => {
  const today = new Date().toISOString().split("T")[0];
  const stats = {
    totalTweets: db.prepare("SELECT COUNT(*) as c FROM tweets").get().c,
    postedToday: db
      .prepare(
        "SELECT COUNT(*) as c FROM tweets WHERE status = 'posted' AND date(posted_at) = ?"
      )
      .get(today).c,
    failedToday: db
      .prepare(
        "SELECT COUNT(*) as c FROM tweets WHERE status = 'failed' AND date(created_at) = ?"
      )
      .get(today).c,
    pendingToday: db
      .prepare(
        "SELECT COUNT(*) as c FROM tweets WHERE status = 'pending' AND date(created_at) = ?"
      )
      .get(today).c,
  };
  res.json(stats);
});

// Generate a preview (don't post)
app.post("/api/preview", async (req, res) => {
  const { count = 4, timeSlot = "14:00" } = req.body;
  try {
    const tweets = await analyzeTrendsAndGenerateTweets(
      Math.min(count, 10),
      timeSlot
    );
    res.json({ tweets });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Post a single tweet manually
app.post("/api/tweet", async (req, res) => {
  const { text } = req.body;
  if (!text || text.length > 280) {
    return res
      .status(400)
      .json({ error: "Tweet text required (max 280 chars)" });
  }

  try {
    const result = await postTweet(text);

    db.prepare(
      "INSERT INTO tweets (content, tweet_id, status, batch_slot, posted_at) VALUES (?, ?, 'posted', 'manual', CURRENT_TIMESTAMP)"
    ).run(text, result.id);

    res.json({ success: true, tweetId: result.id });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Trigger a batch manually
app.post("/api/batch", async (req, res) => {
  const { timeSlot = "14:00" } = req.body;
  try {
    const tweets = await analyzeTrendsAndGenerateTweets(4, timeSlot);
    const results = [];

    for (const tweetText of tweets) {
      const insertStmt = db.prepare(
        "INSERT INTO tweets (content, batch_slot, status) VALUES (?, ?, ?)"
      );
      const row = insertStmt.run(tweetText, `manual-${timeSlot}`, "pending");

      try {
        const posted = await postTweet(tweetText);
        db.prepare(
          "UPDATE tweets SET tweet_id = ?, status = 'posted', posted_at = CURRENT_TIMESTAMP WHERE id = ?"
        ).run(posted.id, row.lastInsertRowid);
        results.push({ text: tweetText, status: "posted", id: posted.id });
      } catch (err) {
        db.prepare(
          "UPDATE tweets SET status = 'failed', error = ? WHERE id = ?"
        ).run(err.message, row.lastInsertRowid);
        results.push({ text: tweetText, status: "failed", error: err.message });
      }

      // Delay between posts
      await new Promise((r) => setTimeout(r, 5000));
    }

    res.json({ results });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.listen(PORT, () => {
  console.log(`\n🐦 Claude X Twitter Bot Dashboard`);
  console.log(`   Running at http://localhost:${PORT}`);
  console.log(`   Configure your X/Twitter credentials via the dashboard\n`);
});
