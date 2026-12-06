-- Impede duas reservas ativas no mesmo horário de início do mesmo estabelecimento.
-- A checagem principal continua sendo feita na transação serializável; este índice
-- é a última linha de defesa contra condições de corrida.
CREATE UNIQUE INDEX "Appointment_active_slot_key"
ON "Appointment" ("establishmentId", "date", "startMinutes")
WHERE "status" IN ('PENDING', 'CONFIRMED');
