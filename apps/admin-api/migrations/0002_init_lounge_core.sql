CREATE TABLE IF NOT EXISTS ugc_drafts (
  draft_id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  payload JSONB NOT NULL,
  visibility TEXT NOT NULL DEFAULT 'private',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS ugc_posts (
  post_id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  review_state TEXT NOT NULL DEFAULT 'pending',
  visibility TEXT NOT NULL DEFAULT 'public',
  rank_score DOUBLE PRECISION NOT NULL DEFAULT 0,
  payload JSONB NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS echo_interactions (
  id TEXT PRIMARY KEY,
  post_id TEXT NOT NULL,
  user_id TEXT NOT NULL,
  echo_type TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(post_id, user_id, echo_type)
);

CREATE TABLE IF NOT EXISTS gift_interactions (
  id TEXT PRIMARY KEY,
  post_id TEXT NOT NULL,
  sender_user_id TEXT NOT NULL,
  receiver_user_id TEXT NOT NULL,
  sticker_id TEXT NOT NULL,
  quantity INT NOT NULL DEFAULT 1,
  payload JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS follow_relations (
  id TEXT PRIMARY KEY,
  follower_user_id TEXT NOT NULL,
  target_user_id TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(follower_user_id, target_user_id)
);

CREATE TABLE IF NOT EXISTS block_relations (
  id TEXT PRIMARY KEY,
  blocker_user_id TEXT NOT NULL,
  target_user_id TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(blocker_user_id, target_user_id)
);
