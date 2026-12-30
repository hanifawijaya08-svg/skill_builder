-- M4 upgrade: encrypted AI provider keys vault + Groq support (ADR-024)
alter table ai_provider_settings drop constraint if exists ai_provider_settings_active_provider_check;
alter table ai_provider_settings add constraint ai_provider_settings_active_provider_check check (active_provider in ('builtin', 'gemini', 'openai', 'openrouter', 'groq'));

alter table ai_proposals drop constraint if exists ai_proposals_provider_check;
alter table ai_proposals add constraint ai_proposals_provider_check check (provider in ('builtin', 'gemini', 'openai', 'openrouter', 'groq'));

create table if not exists ai_provider_keys (
  provider text primary key check (provider in ('gemini', 'openai', 'openrouter', 'groq')),
  encrypted_key text not null,
  key_hint text not null check (char_length(key_hint) between 1 and 32),
  updated_at timestamptz not null default now()
);

alter table ai_provider_keys enable row level security;

drop trigger if exists ai_provider_keys_updated on ai_provider_keys;
create trigger ai_provider_keys_updated before update on ai_provider_keys for each row execute function set_updated_at();

grant select, insert, update, delete on ai_provider_keys to service_role;
