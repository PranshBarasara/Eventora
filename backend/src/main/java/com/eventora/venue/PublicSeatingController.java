package com.eventora.venue;

import com.eventora.venue.SeatingLayoutDto.SeatDto;
import java.util.List;
import java.util.UUID;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/public/events/{eventId}")
public class PublicSeatingController {

    private final VenueSeatingService venueSeatingService;

    public PublicSeatingController(VenueSeatingService venueSeatingService) {
        this.venueSeatingService = venueSeatingService;
    }

    @GetMapping("/seating")
    public ResponseEntity<PublicEventSeatingResponse> getEventSeating(@PathVariable UUID eventId) {
        return ResponseEntity.ok(venueSeatingService.getPublicEventSeating(eventId));
    }

    @GetMapping("/available-seats")
    public ResponseEntity<List<SeatDto>> getAvailableSeats(@PathVariable UUID eventId) {
        return ResponseEntity.ok(venueSeatingService.getPublicAvailableSeats(eventId));
    }
}
