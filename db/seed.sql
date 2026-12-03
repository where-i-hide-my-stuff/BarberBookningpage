-- Sample data for development. Run after schema.sql.
-- The admin password_hash below is a placeholder; replace it with a real hash.

INSERT INTO users (full_name, email, password_hash, role) VALUES
  ('Admin', 'admin@bladeandco.test', 'REPLACE_WITH_REAL_HASH', 'admin');

INSERT INTO services (name, description, price, duration_minutes) VALUES
  ('Classic Cut', 'Scissor or clipper cut with a clean finish.', 25.00, 30),
  ('Beard Trim', 'Shape and line-up with hot towel.', 15.00, 20),
  ('Cut and Beard', 'The full treatment.', 38.00, 50);

INSERT INTO barbers (name, bio) VALUES
  ('Karim', 'Specialist in classic cuts and fades.'),
  ('Omar', 'Beard work and straight-razor shaves.');

INSERT INTO barber_services (barber_id, service_id) VALUES
  (1, 1), (1, 3), (2, 2), (2, 3);

-- Monday to Saturday, 10:00 to 18:00, for both barbers
INSERT INTO working_hours (barber_id, day_of_week, start_time, end_time)
SELECT b.id, d, '10:00', '18:00'
FROM barbers b, generate_series(1, 6) AS d;
