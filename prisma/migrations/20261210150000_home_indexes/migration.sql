-- CreateIndex
CREATE INDEX "attendance_records_orgId_date_idx" ON "attendance_records"("orgId", "date");

-- CreateIndex
CREATE INDEX "employees_orgId_status_idx" ON "employees"("orgId", "status");

-- CreateIndex
CREATE INDEX "employees_managerId_idx" ON "employees"("managerId");

-- CreateIndex
CREATE INDEX "leave_requests_orgId_status_fromDate_idx" ON "leave_requests"("orgId", "status", "fromDate");

-- CreateIndex
CREATE INDEX "notifications_userId_isRead_idx" ON "notifications"("userId", "isRead");

-- CreateIndex
CREATE INDEX "timesheets_orgId_status_weekStart_idx" ON "timesheets"("orgId", "status", "weekStart");

