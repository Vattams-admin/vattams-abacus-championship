-- Storage objects must not inherit table-level access from PUBLIC.
-- Authenticated and service_role retain their explicit privileges and RLS checks.
REVOKE ALL PRIVILEGES ON TABLE storage.objects FROM PUBLIC, anon;
