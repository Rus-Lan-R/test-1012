-- CreateIndex
CREATE INDEX "accounts_user_id_idx" ON "accounts"("user_id");

-- CreateIndex
CREATE INDEX "transactions_account_from_status_idx" ON "transactions"("account_from", "status");

-- CreateIndex
CREATE INDEX "transactions_account_to_status_idx" ON "transactions"("account_to", "status");

-- CreateIndex
CREATE INDEX "transactions_parent_id_status_idx" ON "transactions"("parent_id", "status");

-- CreateIndex
CREATE INDEX "transactions_account_from_created_at_id_idx" ON "transactions"("account_from", "created_at", "id");

-- CreateIndex
CREATE INDEX "transactions_account_to_created_at_id_idx" ON "transactions"("account_to", "created_at", "id");
