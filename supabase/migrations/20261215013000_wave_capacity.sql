-- Wave capacity.
--
-- A wave is one interview day: a date, a time, a hub and the candidates booked
-- into it. Capacity is how many candidates that hub agreed to take that day, and
-- it belongs to the wave rather than to one candidate, so every row in the wave
-- carries the same number. It is nullable: a wave without a stated capacity is
-- simply not capped.

alter table public.applications
  add column if not exists wave_capacity int;

comment on column public.applications.wave_capacity is
  'How many candidates the hub takes in this wave (same value on every row of the wave). NULL means no cap set.';
