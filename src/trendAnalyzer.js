const Anthropic = require("@anthropic-ai/sdk");

const client = new Anthropic();

async function analyzeTrendsAndGenerateTweets(count, timeSlot) {
  const now = new Date();
  const dateStr = now.toLocaleDateString("en-US", {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
  });

  const response = await client.messages.create({
    model: "claude-sonnet-4-20250514",
    max_tokens: 4096,
    messages: [
      {
        role: "user",
        content: `You are a viral social media strategist and content creator. Today is ${dateStr}, and the current time slot is ${timeSlot}.

Your job: Generate ${count} unique, high-quality tweets that will go VIRAL on X/Twitter right now.

RESEARCH APPROACH:
- Think about what's currently trending globally: tech news, AI developments, pop culture, sports, politics, memes, internet culture
- Consider seasonal events, holidays, or major happenings around this date
- Think about what topics are generating the most engagement on social media right now
- Consider the time of day - ${timeSlot} audience behavior differs

TWEET STYLE REQUIREMENTS:
- Mix of styles: some witty/comedic, some thought-provoking, some informative hot-takes
- Use conversational, authentic voice - NOT corporate or robotic
- Include relevant hashtags sparingly (1-2 max per tweet, only when they add value)
- Some tweets should be contrarian or have a unique angle on trending topics
- Use hooks that stop the scroll: bold claims, questions, "unpopular opinion", relatable moments
- Keep most tweets under 200 characters for maximum engagement
- A few can be longer thread-starter style (up to 280 chars)
- NO emojis overload - use them sparingly and strategically
- Reference current events, trending tech, AI news, cultural moments
- Include some tweets that invite replies/engagement (questions, polls-style, "agree or disagree")

IMPORTANT RULES:
- Each tweet must be completely unique and different in topic/style
- Do NOT use generic motivational quotes
- Do NOT be cringe or try-hard
- Sound like a real human with interesting takes, not a brand account
- Vary between: hot takes, observations, humor, informative threads, cultural commentary

Return ONLY a JSON array of tweet strings. No other text. Example format:
["tweet 1 text here", "tweet 2 text here"]`,
      },
    ],
  });

  const text = response.content[0].text.trim();

  // Extract JSON array from response
  const jsonMatch = text.match(/\[[\s\S]*\]/);
  if (!jsonMatch) {
    throw new Error("Failed to parse tweet array from Claude response");
  }

  const tweets = JSON.parse(jsonMatch[0]);

  if (!Array.isArray(tweets) || tweets.length === 0) {
    throw new Error("Invalid tweets array received");
  }

  // Ensure tweets are within character limit
  return tweets.slice(0, count).map((tweet) => {
    if (tweet.length > 280) {
      return tweet.substring(0, 277) + "...";
    }
    return tweet;
  });
}

module.exports = { analyzeTrendsAndGenerateTweets };
