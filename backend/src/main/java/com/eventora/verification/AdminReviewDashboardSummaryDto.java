package com.eventora.verification;

import java.util.List;

public record AdminReviewDashboardSummaryDto(
        long pendingReviewCount,
        long approvedCount,
        long publishedCount,
        long rejectedCount,
        long changesRequestedCount,
        List<AdminEventReviewQueueItemDto> events
) {
}
