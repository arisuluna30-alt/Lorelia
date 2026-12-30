# Lorelia

Next.js app with TypeScript, Tailwind CSS, and `lucide-react`.

## Development

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) to view the app.

Use `npm run build` to create a production build and `npm start` to run it.

## Supabase

Set the project URL and publishable key in `.env.local`:

```env
NEXT_PUBLIC_SUPABASE_URL=https://<project-ref>.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=<publishable-key>
```

Apply [`supabase-schema.sql`](./supabase-schema.sql) in the Supabase SQL Editor
to create the tables, profile trigger, profile metadata fields, friend/favorite
storage, read receipts, Bulletin Board links, RPG membership, roles, chapters,
OOC chat, character HTML sheets and application status, design-frame previews,
custom info pages, per-image crop metadata, and post storage, plus row-level
security policies.
Re-run it if the earlier schema was already installed. Chats, RPG posts, and
unread-message notifications refresh automatically while the app is open.
Restart the development server after changing environment variables.
