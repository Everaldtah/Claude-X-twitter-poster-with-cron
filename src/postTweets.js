require("dotenv").config();
const { analyzeTrendsAndGenerateTweets } = require("./trendAnalyzer");
const { postTweet } = require("./twitterClient");
const db = require("./db");

const SCHEDULE = {
  "10:00": 4,
  "14:00": 4,
  "18:00": 4,
  "20:00": 4,
  "00:00": 4,
};

async function runBatch(timeSlot) {
  const count = SCHEDULE[timeSlot];
  if (!count) {
    console.error(`Unknown time slot: ${timeSlot}`);
    process.exit(1);
  }

  console.log(
    `[${new Date().toISOString()}] Generating ${count} tweets for ${timeSlot} slot...`
  );

  try {
    const tweets = await analyzeTrendsAndGenerateTweets(count, timeSlot);
    console.log(`Generated ${tweets.length} tweets. Posting...`);

    for (let i = 0; i < tweets.length; i++) {
      const tweetText = tweets[i];

      // Store in database
      const insertStmt = db.prepare(
        "INSERT INTO tweets (content, batch_slot, status) VALUES (?, ?, ?)"
      );
      const result = insertStmt.run(tweetText, timeSlot, "pending");
      const tweetRowId = result.lastInsertRowid;

      try {
        const posted = await postTweet(tweetText);
        console.log(
          `  [${i + 1}/${tweets.length}] Posted: "${tweetText.substring(0, 50)}..." -> ID: ${posted.id}`
        );

        db.prepare(
          "UPDATE tweets SET tweet_id = ?, status = 'posted', posted_at = CURRENT_TIMESTAMP WHERE id = ?"
        ).run(posted.id, tweetRowId);

        // Wait 60-90 seconds between tweets to avoid rate limiting and look natural
        if (i < tweets.length - 1) {
          const delay = 60000 + Math.random() * 30000;
          console.log(
            `  Waiting ${Math.round(delay / 1000)}s before next tweet...`
          );
          await new Promise((r) => setTimeout(r, delay));
        }
      } catch (err) {
        console.error(`  [${i + 1}/${tweets.length}] Failed to post: ${err.message}`);
        db.prepare(
          "UPDATE tweets SET status = 'failed', error = ? WHERE id = ?"
        ).run(err.message, tweetRowId);
      }
    }

    console.log(`[${new Date().toISOString()}] Batch ${timeSlot} complete.`);
  } catch (err) {
    console.error(`Fatal error in batch ${timeSlot}:`, err.message);
    process.exit(1);
  }
}

// Allow running directly: node src/postTweets.js 10:00
const slot = process.argv[2];
if (slot) {
  runBatch(slot);
}

module.exports = { runBatch, SCHEDULE };
