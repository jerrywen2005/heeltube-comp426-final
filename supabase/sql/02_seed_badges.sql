-- The three badge types. `allowed_in` says which org channel kinds can use
-- each badge; the API checks it before a channel owner grants a badge.
-- Teacher is never granted by hand: a class channel's owner gets it on creation.

insert into public.badges (slug, label, color, allowed_in) values
  ('teacher', 'Teacher', '#13294B', '{class}'),
  ('ta',      'TA',      '#4B9CD3', '{class}'),
  ('officer', 'Officer', '#7BAFD4', '{club,organization}')
on conflict (slug) do nothing;
