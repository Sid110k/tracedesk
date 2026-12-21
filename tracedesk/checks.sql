-- Only non-empty keys participate in duplicate detection.
WITH repeated AS (
    SELECT customer_id
    FROM records
    WHERE customer_id <> ''
    GROUP BY customer_id
    HAVING COUNT(*) > 1
)
SELECT line, 'duplicate' AS issue, customer_id AS evidence
FROM records JOIN repeated USING (customer_id)
UNION ALL
SELECT line, 'missing_id', 'Blank customer ID' FROM records WHERE customer_id = ''
UNION ALL
SELECT line, 'missing_email', 'Blank email' FROM records WHERE email = ''
UNION ALL
SELECT line, 'owner', COALESCE(NULLIF(owner, ''), 'Blank owner')
FROM records WHERE owner NOT IN (SELECT name FROM teams)
ORDER BY line, issue;
