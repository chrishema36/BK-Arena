SELECT COUNT(*) AS reserved_without_active_hold
FROM "TicketInventory" ti
WHERE ti.status = 'RESERVED'
  AND NOT EXISTS (
    SELECT 1
    FROM "ReservationItem" ri
    JOIN "Reservation" r ON r.id = ri."reservationId"
    WHERE ri."inventoryId" = ti.id AND r.status = 'ACTIVE'
  );

SELECT r.status, COUNT(ri.id) AS items
FROM "Reservation" r
LEFT JOIN "ReservationItem" ri ON ri."reservationId" = r.id
GROUP BY r.status;
