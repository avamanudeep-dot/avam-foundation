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
-- empty means the main gallery; otherwise the name of its folder
ALTER TABLE media ADD COLUMN IF NOT EXISTS folder text NOT NULL DEFAULT '';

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

-- club donations: one row for each member, club and month
CREATE TABLE IF NOT EXISTS donations (
  id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  ref text NOT NULL UNIQUE,
  member_id integer NOT NULL REFERENCES members(id) ON DELETE CASCADE,
  club_slug text NOT NULL,
  club_name text NOT NULL,
  amount integer NOT NULL,
  month text NOT NULL,
  status text NOT NULL CHECK (status IN ('reserved','due','pending','approved','rejected')),
  utr text,
  screenshot bytea,
  screenshot_type text,
  expires_at bigint NOT NULL DEFAULT 0,
  created_at text NOT NULL,
  submitted_at text,
  decided_at text,
  decided_by integer REFERENCES admins(id),
  reject_reason text,
  receipt_no text UNIQUE,
  reminded_at text,
  UNIQUE (member_id, club_slug, month)
);
-- a transaction reference can pay only once
CREATE UNIQUE INDEX IF NOT EXISTS one_payment_per_utr ON donations (upper(utr)) WHERE status IN ('pending','approved');

CREATE TABLE IF NOT EXISTS settings (key text PRIMARY KEY, value text NOT NULL);

CREATE TABLE IF NOT EXISTS audit_log (
  id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  admin_id integer NOT NULL REFERENCES admins(id),
  action text NOT NULL,
  detail text NOT NULL,
  at text NOT NULL
);

CREATE TABLE IF NOT EXISTS notifications (
  id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  to_email text NOT NULL,
  subject text NOT NULL,
  sent boolean NOT NULL,
  error text,
  at text NOT NULL
);

-- winners stay private until the admin publishes them
ALTER TABLE lucky_draws ADD COLUMN IF NOT EXISTS published boolean NOT NULL DEFAULT false;

CREATE TABLE IF NOT EXISTS activities (
  id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  draw_id integer NOT NULL UNIQUE REFERENCES lucky_draws(id) ON DELETE CASCADE,
  title text NOT NULL,
  description text NOT NULL,
  location text NOT NULL,
  budget integer NOT NULL,
  activity_date text NOT NULL,
  expenses text NOT NULL,
  report text NOT NULL,
  video_link text NOT NULL DEFAULT '',
  status text NOT NULL DEFAULT 'Submitted' CHECK (status IN ('Submitted','Approved','Sent back')),
  admin_note text NOT NULL DEFAULT '',
  updated_at text NOT NULL
);

CREATE TABLE IF NOT EXISTS activity_files (
  id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  activity_id integer NOT NULL REFERENCES activities(id) ON DELETE CASCADE,
  data bytea NOT NULL,
  data_type text NOT NULL
);

ALTER TABLE donations ENABLE ROW LEVEL SECURITY;
ALTER TABLE settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE audit_log ENABLE ROW LEVEL SECURITY;
ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE activities ENABLE ROW LEVEL SECURITY;
ALTER TABLE activity_files ENABLE ROW LEVEL SECURITY;

-- special day contributions; donors need not be members
CREATE TABLE IF NOT EXISTS special_donations (
  id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  ref text NOT NULL UNIQUE,
  name text NOT NULL,
  mobile text NOT NULL,
  occasion text NOT NULL,
  occasion_date text NOT NULL,
  amount integer NOT NULL,
  status text NOT NULL DEFAULT 'due' CHECK (status IN ('due','pending','approved','rejected')),
  utr text,
  reject_reason text,
  created_at text NOT NULL,
  submitted_at text,
  decided_at text,
  decided_by integer REFERENCES admins(id)
);
CREATE UNIQUE INDEX IF NOT EXISTS one_special_payment_per_utr ON special_donations (upper(utr)) WHERE status IN ('pending','approved');
ALTER TABLE special_donations ENABLE ROW LEVEL SECURITY;

-- Helping Hands: support applications, their files and history, and donations to them
CREATE TABLE IF NOT EXISTS help_requests (
  id integer PRIMARY KEY,
  ref text NOT NULL UNIQUE,
  access_key text NOT NULL,
  member_id integer REFERENCES members(id) ON DELETE SET NULL,
  details jsonb NOT NULL,
  mobile text NOT NULL,
  email text NOT NULL DEFAULT '',
  category text NOT NULL,
  amount_needed integer NOT NULL CHECK (amount_needed > 0),
  signature text NOT NULL,
  status text NOT NULL DEFAULT 'submitted',
  stage integer NOT NULL DEFAULT 0,
  volunteer_id integer REFERENCES members(id) ON DELETE SET NULL,
  enquiry_date text NOT NULL DEFAULT '',
  assigned_donor text NOT NULL DEFAULT '',
  delivered_amount integer NOT NULL DEFAULT 0,
  public_summary text NOT NULL DEFAULT '',
  published boolean NOT NULL DEFAULT false,
  created_at text NOT NULL
);
CREATE TABLE IF NOT EXISTS help_files (
  id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  request_id integer NOT NULL REFERENCES help_requests(id) ON DELETE CASCADE,
  name text NOT NULL,
  data bytea NOT NULL,
  data_type text NOT NULL,
  at text NOT NULL
);
CREATE TABLE IF NOT EXISTS help_log (
  id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  request_id integer NOT NULL REFERENCES help_requests(id) ON DELETE CASCADE,
  actor text NOT NULL,
  action text NOT NULL,
  -- only public entries are shown to the applicant
  public boolean NOT NULL DEFAULT false,
  at text NOT NULL
);
CREATE TABLE IF NOT EXISTS help_donations (
  id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  ref text NOT NULL UNIQUE,
  request_id integer NOT NULL REFERENCES help_requests(id) ON DELETE CASCADE,
  member_id integer REFERENCES members(id) ON DELETE SET NULL,
  name text NOT NULL,
  mobile text NOT NULL,
  email text NOT NULL DEFAULT '',
  amount integer NOT NULL CHECK (amount > 0),
  utr text NOT NULL,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','approved','rejected')),
  reject_reason text,
  receipt_no text UNIQUE,
  created_at text NOT NULL,
  decided_at text,
  decided_by integer REFERENCES admins(id)
);
CREATE UNIQUE INDEX IF NOT EXISTS one_help_payment_per_utr ON help_donations (upper(utr)) WHERE status IN ('pending','approved');
-- wrong tracking attempts, to stop guessing
CREATE TABLE IF NOT EXISTS help_attempts (ref text NOT NULL, at bigint NOT NULL);
ALTER TABLE help_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE help_files ENABLE ROW LEVEL SECURITY;
ALTER TABLE help_log ENABLE ROW LEVEL SECURITY;
ALTER TABLE help_donations ENABLE ROW LEVEL SECURITY;
ALTER TABLE help_attempts ENABLE ROW LEVEL SECURITY;

-- Merit & Recognition: fresher achievements and the SSC 2027 awards
CREATE TABLE IF NOT EXISTS merit_applications (
  id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  kind text NOT NULL CHECK (kind IN ('fresher','ssc')),
  ref text NOT NULL UNIQUE,
  access_key text NOT NULL,
  mobile text NOT NULL,
  mobile2 text NOT NULL DEFAULT '',
  details jsonb NOT NULL,
  status text NOT NULL,
  stage integer NOT NULL,
  method text NOT NULL DEFAULT '',
  delivery jsonb NOT NULL DEFAULT '{}',
  volunteer_id integer REFERENCES members(id) ON DELETE SET NULL,
  created_at text NOT NULL
);
CREATE TABLE IF NOT EXISTS merit_files (
  id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  application_id integer NOT NULL REFERENCES merit_applications(id) ON DELETE CASCADE,
  purpose text NOT NULL,
  name text NOT NULL,
  data bytea NOT NULL,
  data_type text NOT NULL,
  at text NOT NULL
);
CREATE TABLE IF NOT EXISTS merit_log (
  id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  application_id integer NOT NULL REFERENCES merit_applications(id) ON DELETE CASCADE,
  actor text NOT NULL,
  action text NOT NULL,
  public boolean NOT NULL DEFAULT false,
  at text NOT NULL
);
ALTER TABLE merit_applications ENABLE ROW LEVEL SECURITY;
ALTER TABLE merit_files ENABLE ROW LEVEL SECURITY;
ALTER TABLE merit_log ENABLE ROW LEVEL SECURITY;

-- links a record to the member who was logged in, for the membership dashboard
ALTER TABLE special_donations ADD COLUMN IF NOT EXISTS member_id integer REFERENCES members(id) ON DELETE SET NULL;
ALTER TABLE merit_applications ADD COLUMN IF NOT EXISTS member_id integer REFERENCES members(id) ON DELETE SET NULL;

-- who referred the member at sign up (optional membership ID)
ALTER TABLE members ADD COLUMN IF NOT EXISTS referred_by text NOT NULL DEFAULT '';

-- phase-wise membership fee; members who joined before it are 'free' and are never charged
ALTER TABLE members ADD COLUMN IF NOT EXISTS fee integer NOT NULL DEFAULT 0;
ALTER TABLE members ADD COLUMN IF NOT EXISTS fee_status text NOT NULL DEFAULT 'free' CHECK (fee_status IN ('free','due','pending','approved','rejected'));
ALTER TABLE members ADD COLUMN IF NOT EXISTS fee_utr text;
ALTER TABLE members ADD COLUMN IF NOT EXISTS fee_reason text;
ALTER TABLE members ADD COLUMN IF NOT EXISTS fee_submitted_at text;
ALTER TABLE members ADD COLUMN IF NOT EXISTS fee_decided_at text;
ALTER TABLE members ADD COLUMN IF NOT EXISTS fee_decided_by integer REFERENCES admins(id);
CREATE UNIQUE INDEX IF NOT EXISTS one_membership_payment_per_utr ON members (upper(fee_utr)) WHERE fee_status IN ('pending','approved');

-- two ID sequences: a member gets a permanent ID only after joining (paid and verified, or free).
-- Until then the ID is the placeholder 'NEW-<number>' and fee_status is 'choose', 'due', 'pending' or 'rejected'.
ALTER TABLE members DROP CONSTRAINT IF EXISTS members_fee_status_check;
ALTER TABLE members ADD CONSTRAINT members_fee_status_check CHECK (fee_status IN ('free','choose','due','pending','correction','approved','rejected'));

CREATE OR REPLACE FUNCTION keep_membership_id() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  -- avam.allow_id_change is set, for one transaction, only when the admin gives a member an ID
  IF NEW.membership_id IS DISTINCT FROM OLD.membership_id AND OLD.membership_id NOT LIKE 'NEW-%' AND coalesce(current_setting('avam.allow_id_change', true), '') <> 'on' THEN
    RAISE EXCEPTION 'membership_id cannot be changed';
  END IF;
  RETURN NEW;
END $$;

-- choose your own ID: the number a paying member asked for. It is held until wanted_until, and for as long
-- as the payment is being verified. It becomes the membership ID only when the payment is approved.
ALTER TABLE members ADD COLUMN IF NOT EXISTS wanted_no integer;
ALTER TABLE members ADD COLUMN IF NOT EXISTS wanted_until text;
CREATE UNIQUE INDEX IF NOT EXISTS one_holder_per_member_number ON members (wanted_no) WHERE wanted_no IS NOT NULL;

-- payment proof for the membership fee. fee_number is the ID number the payment was sent for, kept even if rejected.
ALTER TABLE members ADD COLUMN IF NOT EXISTS fee_proof bytea;
ALTER TABLE members ADD COLUMN IF NOT EXISTS fee_proof_type text;
ALTER TABLE members ADD COLUMN IF NOT EXISTS fee_number integer;
UPDATE members SET fee_number = wanted_no WHERE fee_number IS NULL AND fee_status = 'pending';

-- PIN code; members who joined earlier have it empty
ALTER TABLE members ADD COLUMN IF NOT EXISTS pincode text NOT NULL DEFAULT '';

-- a title shown on the card (no access rights), and a card design the admin picked; empty follows the payment
ALTER TABLE members ADD COLUMN IF NOT EXISTS designation text NOT NULL DEFAULT '';
ALTER TABLE members ADD COLUMN IF NOT EXISTS card_type text NOT NULL DEFAULT '' CHECK (card_type IN ('','gold','silver','green'));

-- numbers the admin has blocked or reserved; nobody can choose them until released or given out by the admin
CREATE TABLE IF NOT EXISTS id_blocks (
  number integer PRIMARY KEY CHECK (number > 0),
  kind text NOT NULL CHECK (kind IN ('blocked','reserved')),
  reason text NOT NULL DEFAULT '',
  admin_id integer REFERENCES admins(id),
  at text NOT NULL
);
ALTER TABLE id_blocks ENABLE ROW LEVEL SECURITY;

-- 1 to 5 were kept back before this table existed; put them in once, unless someone already has the number
INSERT INTO id_blocks (number, kind, reason, at)
SELECT n, 'blocked', 'Kept back by the foundation', '2026-12-29T00:00:00.000Z' FROM generate_series(1, 5) AS n
WHERE NOT EXISTS (SELECT 1 FROM counters WHERE name = 'blocks_seeded')
  AND NOT EXISTS (SELECT 1 FROM members WHERE membership_id ~ ('^AVAM-?0*' || n || '$'))
ON CONFLICT (number) DO NOTHING;
INSERT INTO counters (name, value) VALUES ('blocks_seeded', 1) ON CONFLICT (name) DO NOTHING;

-- birthday notifications the admin has marked as read: one per member per year
CREATE TABLE IF NOT EXISTS birthday_reads (
  member_id integer NOT NULL REFERENCES members(id) ON DELETE CASCADE,
  year integer NOT NULL,
  read_at text NOT NULL,
  PRIMARY KEY (member_id, year)
);
ALTER TABLE birthday_reads ENABLE ROW LEVEL SECURITY;
