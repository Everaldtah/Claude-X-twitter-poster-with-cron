#!/usr/bin/env node

/**
 * Sets up system crontab entries for the tweet bot.
 * Run: node src/setupCron.js
 *
 * This creates crontab entries that call `node src/postTweets.js <slot>`
 * at each scheduled time. Alternative to running the node-cron daemon.
 */

const { execSync } = require("child_process");
const path = require("path");

const projectDir = path.resolve(__dirname, "..");
const nodeCmd = process.execPath;
const scriptPath = path.join(projectDir, "src", "postTweets.js");

const schedule = [
  { cron: "0 10 * * *", slot: "10:00", label: "10 AM" },
  { cron: "0 14 * * *", slot: "14:00", label: "2 PM" },
  { cron: "0 18 * * *", slot: "18:00", label: "6 PM" },
  { cron: "0 20 * * *", slot: "20:00", label: "8 PM" },
  { cron: "0 0 * * *", slot: "00:00", label: "12 AM" },
];

const marker = "# claude-x-twitter-bot";

// Get current crontab
let currentCron = "";
try {
  currentCron = execSync("crontab -l 2>/dev/null", { encoding: "utf-8" });
} catch {
  currentCron = "";
}

// Remove existing bot entries
const filteredLines = currentCron
  .split("\n")
  .filter((line) => !line.includes(marker) && line.trim() !== "");

// Add new entries
const envLine = `ANTHROPIC_API_KEY=${process.env.ANTHROPIC_API_KEY || "YOUR_KEY_HERE"}`;
const newEntries = schedule.map(
  (s) =>
    `${s.cron} cd ${projectDir} && ${nodeCmd} ${scriptPath} ${s.slot} >> ${projectDir}/data/cron.log 2>&1 ${marker} ${s.label}`
);

const fullCron = [...filteredLines, "", envLine, ...newEntries, ""].join("\n");

try {
  execSync(`echo '${fullCron.replace(/'/g, "'\\''")}' | crontab -`, {
    encoding: "utf-8",
  });
  console.log("Crontab updated successfully!\n");
  console.log("Scheduled entries:");
  schedule.forEach((s) => console.log(`  ${s.label} -> 4 tweets`));
  console.log(`\nTotal: 20 tweets/day`);
  console.log(`\nView with: crontab -l`);
  console.log(`Logs at: ${projectDir}/data/cron.log`);
} catch (err) {
  console.error("Failed to update crontab:", err.message);
  console.log("\nYou can manually add these to your crontab (crontab -e):\n");
  newEntries.forEach((e) => console.log(e));
}
