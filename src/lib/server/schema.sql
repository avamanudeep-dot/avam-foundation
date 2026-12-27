CREATE TABLE IF NOT EXISTS members (
  id integer PRIMARY KEY,
  membership_id text NOT NULL UNIQUE,
  name text NOT NULL,
  mobile text NOT NULL UNIQUE CHECK (length(mobile) = 10),
  email text NOT NULL,
  blood_group text NOT NULL CHECK (blood_group IN ('A+','A-','B+','B-','AB+','AB-','O+','O-')),
  marital_status text NOT NULL CHECK (marital_status IN ('Single','Married','Divorced','Widowed','Prefer not to disclose')),
  gothram text NOT NULL,
  mandal text NOT NULL,
  district text NOT NULL,
  village text NOT NULL,
  house_no text NOT NULL,
  landmark text NOT NULL DEFAULT '',
  password_hash text NOT NULL,
  photo bytea,
  photo_type text,
  status text NOT NULL DEFAULT 'Active' CHECK (status IN ('Active','Inactive')),
  joined_at text NOT NULL
);

-- last member number handed out; it only goes up, so a deleted ID is never reused
CREATE TABLE IF NOT EXISTS counters (name text PRIMARY KEY, value integer NOT NULL);

CREATE OR REPLACE FUNCTION keep_membership_id() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF NEW.membership_id IS DISTINCT FROM OLD.membership_id THEN
    RAISE EXCEPTION 'membership_id cannot be changed';
  END IF;
  RETURN NEW;
END $$;

CREATE OR REPLACE TRIGGER members_keep_membership_id
BEFORE UPDATE ON members FOR EACH ROW EXECUTE FUNCTION keep_membership_id();

CREATE TABLE IF NOT EXISTS admins (
  id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  mobile text NOT NULL UNIQUE,
  password_hash text NOT NULL,
  created_at text NOT NULL
);

CREATE TABLE IF NOT EXISTS sessions (
  token_hash text PRIMARY KEY,
  role text NOT NULL CHECK (role IN ('member','admin')),
  user_id integer NOT NULL,
  expires_at bigint NOT NULL
);

CREATE TABLE IF NOT EXISTS club_purchases (
  id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  member_id integer NOT NULL REFERENCES members(id) ON DELETE CASCADE,
  club_slug text NOT NULL,
  club_name text NOT NULL,
  amount integer NOT NULL,
  purchased_at text NOT NULL,
  recorded_by integer NOT NULL REFERENCES admins(id),
  cancelled_at text
);

CREATE UNIQUE INDEX IF NOT EXISTS one_active_club_per_member
ON club_purchases (member_id, club_slug) WHERE cancelled_at IS NULL;

-- Supabase publishes these tables through its web API. Row level security with no
-- policies blocks that completely; this website connects as the owner and is not affected.
ALTER TABLE members ENABLE ROW LEVEL SECURITY;
ALTER TABLE counters ENABLE ROW LEVEL SECURITY;
ALTER TABLE admins ENABLE ROW LEVEL SECURITY;
ALTER TABLE sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE club_purchases ENABLE ROW LEVEL SECURITY;

-- gallery photos and videos, managed from /admin/media
CREATE TABLE IF NOT EXISTS media (
  id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  kind text NOT NULL CHECK (kind IN ('photo','video')),
  caption text NOT NULL DEFAULT '',
  -- a photo is either a file that ships with the website (src) or an upload (data)
  src text,
  data bytea,
  data_type text,
  youtube_id text,
  version integer NOT NULL DEFAULT 1
);
ALTER TABLE media ENABLE ROW LEVEL SECURITY;

-- put the website's four original photos in once, so the admin can edit them
INSERT INTO media (kind, caption, src)
SELECT 'photo', v.caption, v.src FROM (VALUES
  ('Together We Grow', '/images/gallery-together.png'),
  ('Support Builds Tomorrows', '/images/gallery-plant.png'),
  ('Food Brings Hope', '/images/gallery-food.png'),
  ('Education Changes Lives', '/images/gallery-education.png')
) AS v(caption, src)
WHERE NOT EXISTS (SELECT 1 FROM counters WHERE name = 'media_seeded');
INSERT INTO counters (name, value) VALUES ('media_seeded', 1) ON CONFLICT (name) DO NOTHING;

-- added for the membership card; members who joined earlier have it empty
ALTER TABLE members ADD COLUMN IF NOT EXISTS surname text NOT NULL DEFAULT '';
ALTER TABLE members ADD COLUMN IF NOT EXISTS dob text NOT NULL DEFAULT '';

-- monthly lucky draw: one winner for each club in a month
CREATE TABLE IF NOT EXISTS lucky_draws (
  id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  club_slug text NOT NULL,
  club_name text NOT NULL,
  month text NOT NULL,
  member_id integer NOT NULL REFERENCES members(id) ON DELETE CASCADE,
  drawn_at text NOT NULL,
  drawn_by integer NOT NULL REFERENCES admins(id),
  UNIQUE (club_slug, month)
);
ALTER TABLE lucky_draws ENABLE ROW LEVEL SECURITY;
