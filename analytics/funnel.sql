-- SQLite. One assigned task per participant. 'raw' is the imported CSV.
-- Cohort clock: settings.cut_s. Match on event time, not ingestion order.
CREATE TEMP VIEW visible AS
SELECT DISTINCT event_id, participant, arm, second, event
FROM raw WHERE second <= (SELECT cut_s FROM settings);

CREATE TEMP VIEW collision AS
SELECT event_id FROM visible GROUP BY event_id HAVING COUNT(*) > 1;

CREATE TEMP VIEW cohort AS
WITH ids AS (
  SELECT participant, MIN(arm) AS arm, COUNT(DISTINCT arm) AS arms,
         MIN(CASE WHEN event = 'start' THEN second END) AS started,
         MAX(event_id IN (SELECT event_id FROM collision)) AS id_conflict
  FROM visible GROUP BY participant
)
SELECT ids.*, started + window_s AS deadline,
       CASE WHEN id_conflict THEN 'id_conflict'
            WHEN arms <> 1 THEN 'mixed_arm'
            WHEN started IS NULL THEN 'missing_start'
            WHEN started + window_s > cut_s THEN 'still_observing'
            ELSE 'eligible' END AS reason
FROM ids CROSS JOIN settings;

-- A missing result still contributes a task to the denominator.
CREATE TEMP VIEW task_funnel AS
WITH first_screen AS (
  SELECT c.participant, c.arm, c.started, c.deadline, MIN(v.second) AS shown
  FROM cohort c LEFT JOIN visible v
    ON c.participant = v.participant AND v.event='shown'
   AND v.second BETWEEN c.started AND c.deadline
  WHERE c.reason = 'eligible'
  GROUP BY c.participant, c.arm, c.started, c.deadline
), sequence AS (
  SELECT f.*, MIN(CASE WHEN v.event = 'open' THEN v.second END) AS opened,
         MIN(CASE WHEN v.event IN ('right','wrong') THEN v.second END) AS judged
  FROM first_screen f LEFT JOIN visible v
    ON f.participant = v.participant AND v.second BETWEEN f.shown AND f.deadline
  GROUP BY f.participant, f.arm, f.started, f.deadline, f.shown
)
SELECT s.*, CASE WHEN judged IS NULL THEN 'unknown'
                 WHEN COUNT(DISTINCT g.event)>1 THEN 'ambiguous'
                 ELSE MIN(g.event) END AS verdict
FROM sequence s LEFT JOIN visible g
  ON g.participant = s.participant AND g.second = s.judged AND g.event IN ('right','wrong')
GROUP BY s.participant, s.arm, s.started, s.deadline, s.shown, s.opened, s.judged;

CREATE TEMP VIEW report AS
SELECT arm, COUNT(*) AS eligible, COUNT(shown) AS result_views,
       COUNT(opened) AS source_opens, SUM(verdict='right') AS correct,
       SUM(verdict='wrong') AS incorrect, SUM(verdict IN ('ambiguous','unknown')) AS unresolved,
       ROUND(100.0*SUM(verdict='right')/COUNT(*),1) AS success_pct
FROM task_funnel GROUP BY arm;
