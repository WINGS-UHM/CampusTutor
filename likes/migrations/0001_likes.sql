CREATE TABLE likes (
  browser_hash TEXT PRIMARY KEY
) WITHOUT ROWID;

-- Keep reads constant-cost as the number of visitors grows.
CREATE TABLE totals (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  likes INTEGER NOT NULL CHECK (likes >= 0)
);
INSERT INTO totals VALUES (1, 0);

CREATE TRIGGER add_like AFTER INSERT ON likes BEGIN
  UPDATE totals SET likes = likes + 1 WHERE id = 1;
END;
CREATE TRIGGER remove_like AFTER DELETE ON likes BEGIN
  UPDATE totals SET likes = likes - 1 WHERE id = 1;
END;
