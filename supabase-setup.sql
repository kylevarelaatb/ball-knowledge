-- Ball Knowledge: crowd-scoring database
-- Paste this whole file into Supabase > SQL Editor > New query, then press Run.
-- Safe to run more than once.

-- How many players gave each answer, per daily set and prompt
create table if not exists public.answer_counts (
  set_date date     not null,
  q        smallint not null,
  answer   text     not null,
  n        integer  not null default 0,
  primary key (set_date, q, answer)
);

-- One row per device per day, so a refresh can't count the same play twice
create table if not exists public.plays (
  set_date   date        not null,
  client_id  uuid        not null,
  created_at timestamptz not null default now(),
  primary key (set_date, client_id)
);

alter table public.answer_counts enable row level security;
alter table public.plays enable row level security;

-- Anyone can read the counts; nobody can write to either table directly
drop policy if exists "counts are public" on public.answer_counts;
create policy "counts are public" on public.answer_counts
  for select to anon, authenticated using (true);
grant select on public.answer_counts to anon, authenticated;

-- The only way in: record one finished play
create or replace function public.submit_play(p_date date, p_client uuid, p_answers jsonb)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  item jsonb;
begin
  -- only today's set (with a day of slack either side for time zones)
  if p_date < current_date - 1 or p_date > current_date + 1 then
    return false;
  end if;
  if jsonb_typeof(p_answers) <> 'array' or jsonb_array_length(p_answers) > 10 then
    return false;
  end if;

  begin
    insert into plays (set_date, client_id) values (p_date, p_client);
  exception when unique_violation then
    return false;  -- this device already played this set
  end;

  for item in select * from jsonb_array_elements(p_answers) loop
    if (item->>'q') ~ '^[0-9]$' and length(coalesce(item->>'a', '')) between 1 and 60 then
      insert into answer_counts (set_date, q, answer, n)
      values (p_date, (item->>'q')::smallint, item->>'a', 1)
      on conflict (set_date, q, answer) do update set n = answer_counts.n + 1;
    end if;
  end loop;

  return true;
end;
$$;

revoke all on function public.submit_play(date, uuid, jsonb) from public;
grant execute on function public.submit_play(date, uuid, jsonb) to anon, authenticated;
