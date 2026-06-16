package com.sustainability.tracker.controller;

import com.sustainability.tracker.model.AuditLog;
import com.sustainability.tracker.model.User;
import com.sustainability.tracker.repository.AuditLogRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import javax.servlet.http.HttpSession;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Optional;

@RestController
@RequestMapping("/api/audits")
@SuppressWarnings("null")
public class AuditController {

    @Autowired
    private AuditLogRepository auditLogRepository;

    @GetMapping
    public ResponseEntity<?> getAudits(HttpSession session) {
        User user = (User) session.getAttribute("user");
        if (user == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(Map.of("error", "Unauthorized access. Please log in."));
        }

        List<AuditLog> audits = auditLogRepository.findByUserOrderByTimestampDesc(user);
        List<Map<String, Object>> response = new ArrayList<>();
        
        for (AuditLog audit : audits) {
            response.add(Map.of(
                "id", audit.getId(),
                "date", audit.getDate(),
                "timestamp", audit.getTimestamp(),
                "transport", audit.getTransport(),
                "energy", audit.getEnergy(),
                "diet", audit.getDiet(),
                "waste", audit.getWaste(),
                "total", audit.getTotal()
            ));
        }
        return ResponseEntity.ok(response);
    }

    @PostMapping
    public ResponseEntity<?> saveAudit(@RequestBody Map<String, Object> payload, HttpSession session) {
        User user = (User) session.getAttribute("user");
        if (user == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(Map.of("error", "Unauthorized access."));
        }

        try {
            String date = (String) payload.get("date");
            Long timestamp = ((Number) payload.get("timestamp")).longValue();
            Double transport = ((Number) payload.get("transport")).doubleValue();
            Double energy = ((Number) payload.get("energy")).doubleValue();
            Double diet = ((Number) payload.get("diet")).doubleValue();
            Double waste = ((Number) payload.get("waste")).doubleValue();
            Double total = ((Number) payload.get("total")).doubleValue();

            AuditLog audit = new AuditLog(user, date, timestamp, transport, energy, diet, waste, total);
            auditLogRepository.save(audit);

            return ResponseEntity.status(HttpStatus.CREATED)
                    .body(Map.of("message", "Audit saved successfully.", "id", audit.getId()));
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                    .body(Map.of("error", "Invalid audit calculation fields: " + e.getMessage()));
        }
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<?> deleteAudit(@PathVariable Long id, HttpSession session) {
        User user = (User) session.getAttribute("user");
        if (user == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(Map.of("error", "Unauthorized access."));
        }

        Optional<AuditLog> auditOpt = auditLogRepository.findById(id);
        if (auditOpt.isEmpty() || !auditOpt.get().getUser().getId().equals(user.getId())) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND)
                    .body(Map.of("error", "Audit log not found or unauthorized."));
        }

        try {
            auditLogRepository.deleteById(id);
            return ResponseEntity.ok(Map.of("message", "Audit deleted successfully."));
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(Map.of("error", "Failed to delete calculation: " + e.getMessage()));
        }
    }
}
