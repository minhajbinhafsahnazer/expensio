/**
 * ai/context/knowledge/app-overview.ts
 *
 * Static knowledge document: What Wazn is, what it does, and its features.
 *
 * Migration path:
 *   Phase 1 (current) — injected as plain text into the system prompt.
 *   Phase 2           — chunked and stored in a vector DB (pgvector / Pinecone).
 *                       The AI will retrieve relevant chunks via similarity search.
 */

export const APP_OVERVIEW_KNOWLEDGE = `
## WAZN — PRODUCT KNOWLEDGE BASE

### What is Wazn?
Wazn is a personal finance intelligence app — a mobile-first, offline-capable expense tracker
designed to help users understand where their money goes and stay in control of their spending.
The name "Wazn" means "weight" or "balance" in Arabic, reflecting its focus on financial balance.

Wazn's core promise: recording an expense should always be fast, predictable, offline-capable,
recoverable, and simple.

---

### Core Features

#### 1. Expense & Income Tracking
- Users log expenses and income as transactions.
- Each transaction has: amount, description, category, date ("Spent on"), type (expense/income),
  and an optional note.
- Transactions are stored locally first (offline-first) and synced to the server in the background.
- Users can edit or delete any transaction.

#### 2. Categories
- Transactions are assigned to categories (e.g. Food & Dining, Transport and Vehicle, Shopping,
  Entertainment, Health & Medical, Education, Travel, Bills & Utilities, Personal Care,
  Housing & Rent, Investment & Savings, Gifts & Donations, Business & Work, Uncategorized).
- Users can create custom categories in addition to the built-in ones.
- **Superior Categories** (optional, can be enabled in Profile): an AI-powered feature that
  intelligently groups specific items under broader parent categories. Example: "Burger", "Pizza",
  and "Sushi" all map to "Food & Dining" automatically. This makes analytics more meaningful.

#### 3. Monthly Budget
- Users can set a monthly spending budget.
- The Home screen shows how much of the budget has been used and how much remains.
- Budget is per-month and per-user.
- To set or update a budget: go to the Home screen → tap the budget card or the "Set Budget" button.

#### 4. Financial Goals
- Users can create savings goals (e.g. "Emergency Fund", "New Laptop", "Vacation").
- Each goal has: title, target amount, current saved amount, priority (low/medium/high),
  optional target date, and a colour tag.
- Goals can be ACTIVE, COMPLETED, or ARCHIVED.
- Users log progress manually by adding amounts to a goal.
- Goals are visible on the Portfolio page.

#### 5. Analytics
- The Analytics page shows spending breakdowns by category over different timeframes
  (current month, last month, last 3 months, last 6 months, year to date).
- Includes a donut chart of category distribution, top spending categories, and trend lines.

#### 6. Portfolio
- The Portfolio page gives a high-level financial overview: net worth snapshot, goal progress,
  debt tracking, and spending trends over time.
- It is the "big picture" view of the user's finances.

#### 7. Debt Tracking
- Users can log and track debts (money they owe or money owed to them).
- Visible on the Portfolio page.

#### 8. AI Copilot (this feature — you!)
- The AI Copilot is a conversational finance assistant built into Wazn.
- It can answer questions about the app, help users understand their finances,
  and analyse spending data when given access to it.
- The AI Copilot page is accessible from the bottom navigation bar (sparkle/star icon).
- In the future, it will have full access to all user financial data for personalised insights.

#### 9. Offline-First Architecture
- Wazn works fully offline. All data is saved to the device first.
- Changes sync automatically to the server when the device is online.
- Users can see sync status and trigger a manual sync from the Profile page.

#### 10. Multi-Currency Support
- Wazn supports multiple currencies. Each user has a primary currency.
- With Multi-Currency mode enabled (in Profile → Advanced), individual transactions can be
  recorded in different currencies.
- The primary currency is used for all budgets, goals, and analytics summaries.

---

### App Navigation — Bottom Navigation Bar
The app has 4 main tabs in the bottom navigation:
1. **Home** (house icon) — Dashboard: today's summary, budget progress, recent transactions,
   quick-add expense button.
2. **Analytics** (chart icon) — Spending breakdown by category, trends over time.
3. **Portfolio** (briefcase/layers icon) — Goals, debts, net worth overview.
4. **AI Copilot** (sparkle icon) — This chat interface.

Profile/Settings is accessible by tapping the user avatar or profile icon (top right of Home,
or via bottom nav on some layouts).

---

### How To — Common User Questions

#### "How do I change my currency?"
Go to: **Profile** (tap your avatar/profile icon, top-right of the Home screen or from the
navigation) → scroll to the **Preferences** section → tap **Currency** → select your currency
from the list. You will be asked to confirm because changing currency converts the display of
all your data. Note: a data re-sync may occur.

#### "How do I set a monthly budget?"
Go to: **Home** screen → tap the budget card at the top → enter your monthly spending limit → save.
Alternatively, if no budget is set, a prompt will appear on the Home screen.

#### "How do I add a transaction?"
On the **Home** screen, tap the large **+** (plus/add) button → fill in amount, description,
category, date, and type (expense or income) → save. Wazn supports quick-entry and works offline.

#### "How do I create a savings goal?"
Go to: **Portfolio** page → tap **Add Goal** → fill in title, target amount, optional current
amount, priority, target date, and colour → save.

#### "What is Superior Categories?"
Superior Categories is an AI feature that groups your specific transaction labels into smart
parent categories automatically. For example, instead of seeing 40 different food item names
in your analytics, they all appear under "Food & Dining". Enable it in:
**Profile** → **Advanced** → toggle **Superior Categories**.

#### "Am I on track with my budget?"
If you ask this, I can look at your current month's spending against your set budget and tell you
exactly how much you've spent, how much you have left, how many days remain in the month,
and whether you're on pace to stay within budget. Just ask!

#### "How does offline sync work?"
Wazn saves all your data locally on your device first. When you're online, it automatically
syncs to the cloud. You can see the sync status (online/offline indicator and pending count)
on your Profile page. Tap "Sync Now" to force a sync manually.

#### "How do I enable Multi-Currency?"
Go to: **Profile** → scroll to **Advanced** section → toggle **Multi-Currency Mode**.
When enabled, each transaction can be recorded in a different currency than your primary currency.

#### "What is the Portfolio page?"
Portfolio is your financial big-picture view. It shows:
- Your savings goals and progress toward each one
- Any debts you're tracking
- A net-worth or spending overview over time
Navigate there via the Portfolio tab (briefcase icon) in the bottom navigation.
`.trim();
