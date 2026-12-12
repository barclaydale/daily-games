-- Krillion #150, entered by hand from the share text. Keeps any result already saved for the day.
INSERT INTO "Result" ("game", "puzzleDate", "score", "maxScore", "won", "summary", "raw", "device")
VALUES ('krillion', '2026-12-12', 385, 700, NULL, '385 m · 6/7 answered',
        '{"dayNumber": 150, "score": 385, "share": "🏮🦑🦑⬛🦑🦑🦑", "source": "manual"}'::jsonb, 'Manual')
ON CONFLICT ("game", "puzzleDate") DO NOTHING;
