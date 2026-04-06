# Claude X Twitter Bot

AI-powered Twitter/X bot that posts 20 viral tweets daily using Claude. It analyzes trending topics and generates high-quality, engaging tweets - comedic, informative, and attention-grabbing.

## Features

- **AI Tweet Generation** - Uses Claude to analyze trends and craft viral tweets
- **Auto-Scheduling** - 20 tweets/day across 5 time slots (4 each)
- **Web Dashboard** - Login panel, tweet preview, manual posting, history
- **Dual Cron Support** - Node.js in-process cron OR system crontab

## Schedule

| Time     | Tweets | Audience          |
|----------|--------|-------------------|
| 10:00 AM | 4      | Morning scrollers |
| 2:00 PM  | 4      | Lunch break       |
| 6:00 PM  | 4      | After work        |
| 8:00 PM  | 4      | Prime time        |
| 12:00 AM | 4      | Night owls        |

## Quick Start

### 1. Install

```bash
npm install
```

### 2. Configure

```bash
cp .env.example .env
# Edit .env with your ANTHROPIC_API_KEY
```

### 3. Start Dashboard

```bash
npm start
# Open http://localhost:3000
# Enter your X/Twitter API credentials in the "X Login" tab
```

### 4. Run the Scheduler

**Option A: Node.js cron (recommended for development)**
```bash
npm run cron
```

**Option B: System crontab (recommended for production)**
```bash
npm run setup-cron
```

**Option C: Manual single batch**
```bash
npm run post -- 10:00   # Post 4 tweets for the 10 AM slot
npm run post -- 14:00   # Post 4 tweets for the 2 PM slot
```

## Getting X/Twitter API Keys

1. Go to [developer.twitter.com](https://developer.twitter.com/en/portal/dashboard)
2. Create a project and app
3. Enable **OAuth 1.0a** with **Read and Write** permissions
4. Generate your API Key, API Secret, Access Token, and Access Token Secret
5. Enter them in the dashboard's "X Login" tab or in `.env`

## Architecture

```
src/
  server.js          - Express web dashboard + API
  cron.js            - Node.js cron scheduler
  postTweets.js      - Batch tweet generation & posting
  trendAnalyzer.js   - Claude AI tweet generation
  twitterClient.js   - X/Twitter API integration
  db.js              - SQLite database (credentials, history)
  setupCron.js       - System crontab installer
public/
  index.html         - Dashboard UI
```

## Environment Variables

| Variable | Required | Description |
|----------|----------|-------------|
| `ANTHROPIC_API_KEY` | Yes | Claude API key |
| `TWITTER_API_KEY` | No* | X API key (or set via dashboard) |
| `TWITTER_API_SECRET` | No* | X API secret |
| `TWITTER_ACCESS_TOKEN` | No* | X access token |
| `TWITTER_ACCESS_SECRET` | No* | X access token secret |
| `PORT` | No | Server port (default: 3000) |
| `TIMEZONE` | No | Cron timezone (default: America/New_York) |
| `SESSION_SECRET` | No | Express session secret |

*Can be configured via the web dashboard instead.
