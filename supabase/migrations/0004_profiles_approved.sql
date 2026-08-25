-- Gates login behind admin approval. Existing accounts are grandfathered in
-- as approved (they were already trusted); only accounts created from now
-- on start out unapproved.
alter table public.profiles add column if not exists approved boolean not null default false;
update public.profiles set approved = true where approved = false;
alter table public.profiles alter column approved set default false;
