-- SEI user workspace queries

-- 1. Saved companies for a user
SELECT u.email, c.name AS saved_company, sc.created_at AS saved_at
FROM saved_companies sc
JOIN users u ON u.id = sc.user_id
JOIN companies c ON c.id = sc.company_id
ORDER BY sc.created_at DESC;

-- 2. Lead list with company and lead status
SELECT u.email, l.name AS lead_list, c.name AS company,
       i.status, i.notes
FROM buyer_lead_lists l
JOIN users u ON u.id = l.user_id
JOIN buyer_lead_list_items i ON i.lead_list_id = l.id
JOIN companies c ON c.id = i.company_id
ORDER BY l.name, c.name;

-- 3. Count leads by status
SELECT status, COUNT(*) AS lead_count
FROM buyer_lead_list_items
GROUP BY status
ORDER BY lead_count DESC;
