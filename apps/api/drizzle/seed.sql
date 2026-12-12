-- Seed SOMENTE para desenvolvimento local (npm run db:setup).
-- Usuários de exemplo — troque as senhas antes de qualquer uso real:
--   admin@exemplo.com.br    / admin123    (administrador da plataforma)
--   corretor@exemplo.com.br / corretor123 (corretor da imobiliária exemplo)
-- Idempotente: rodar de novo não duplica nada.

INSERT OR IGNORE INTO plans (id, name, slug, max_users, price_cents, active, created_at, updated_at) VALUES
  ('11111111-1111-4111-8111-111111111111', 'Essencial', 'essencial', 5, 4990, 1, '2026-12-11T00:00:00.000Z', '2026-12-11T00:00:00.000Z'),
  ('22222222-2222-4222-8222-222222222222', 'Profissional', 'profissional', 15, 9990, 1, '2026-12-11T00:00:00.000Z', '2026-12-11T00:00:00.000Z'),
  ('33333333-3333-4333-8333-333333333333', 'Ilimitado', 'ilimitado', NULL, 19990, 1, '2026-12-11T00:00:00.000Z', '2026-12-11T00:00:00.000Z');

INSERT OR IGNORE INTO tenants (id, name, slug, status, plan_id, created_at, updated_at) VALUES
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'Imobiliária Exemplo', 'imobiliaria-exemplo', 'active', '11111111-1111-4111-8111-111111111111', '2026-12-11T00:00:00.000Z', '2026-12-11T00:00:00.000Z');

INSERT OR IGNORE INTO users (id, tenant_id, name, email, password_hash, salt, role, active, failed_attempts, locked_until, created_at, updated_at) VALUES
  ('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'Administrador Exemplo', 'admin@exemplo.com.br', 'pbkdf2$100000$K6BO6G6PGAhw/Tbvu/jkSg==$OZBWe15cX4xKw+AtP/ZoFuTZ0Jh1W0sQP4VtFroYlZA=', 'K6BO6G6PGAhw/Tbvu/jkSg==', 'platform_admin', 1, 0, NULL, '2026-12-11T00:00:00.000Z', '2026-12-11T00:00:00.000Z'),
  ('cccccccc-cccc-4ccc-8ccc-cccccccccccc', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'Corretor Exemplo', 'corretor@exemplo.com.br', 'pbkdf2$100000$UiBFDHgesgf8q9IUBWu0nw==$4XIWpbg2MYH7PTGIVoxmJJ+1L3B9u5c/1kccdsLXOMM=', 'UiBFDHgesgf8q9IUBWu0nw==', 'corretor', 1, 0, NULL, '2026-12-11T00:00:00.000Z', '2026-12-11T00:00:00.000Z');
