-- Add basic indexes for common inventory list/search/filter workloads.
CREATE INDEX "items_code_idx" ON "items"("code");
CREATE INDEX "items_name_idx" ON "items"("name");
CREATE INDEX "items_status_idx" ON "items"("status");
CREATE INDEX "stock_transactions_type_idx" ON "stock_transactions"("type");
