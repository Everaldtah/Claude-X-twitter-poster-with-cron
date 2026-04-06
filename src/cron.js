require("dotenv").config();
const cron = require("node-cron");
const { runBatch, SCHEDULE } = require("./postTweets");

const timezone = process.env.TIMEZONE || "America/New_York";

console.log("=== Claude X Twitter Bot - Cron Scheduler ===");
console.log(`Timezone: ${timezone}`);
console.log("Schedule: 20 tweets/day across 5 time slots (4 each)");
console.log("  10:00 AM - 4 tweets");
console.log("  02:00 PM - 4 tweets");
console.log("  06:00 PM - 4 tweets");
console.log("  08:00 PM - 4 tweets");
console.log("  12:00 AM - 4 tweets");
console.log("==========================================\n");

// 10:00 AM
cron.schedule(
  "0 10 * * *",
  () => {
    console.log("Triggering 10:00 AM batch...");
    runBatch("10:00");
  },
  { timezone }
);

// 2:00 PM
cron.schedule(
  "0 14 * * *",
  () => {
    console.log("Triggering 2:00 PM batch...");
    runBatch("14:00");
  },
  { timezone }
);

// 6:00 PM
cron.schedule(
  "0 18 * * *",
  () => {
    console.log("Triggering 6:00 PM batch...");
    runBatch("18:00");
  },
  { timezone }
);

// 8:00 PM
cron.schedule(
  "0 20 * * *",
  () => {
    console.log("Triggering 8:00 PM batch...");
    runBatch("20:00");
  },
  { timezone }
);

// 12:00 AM (Midnight)
cron.schedule(
  "0 0 * * *",
  () => {
    console.log("Triggering 12:00 AM batch...");
    runBatch("00:00");
  },
  { timezone }
);

console.log("Cron scheduler is running. Waiting for scheduled times...\n");
