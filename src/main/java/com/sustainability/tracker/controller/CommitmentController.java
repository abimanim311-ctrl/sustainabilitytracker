package com.sustainability.tracker.controller;

import com.sustainability.tracker.model.Commitment;
import com.sustainability.tracker.model.User;
import com.sustainability.tracker.repository.CommitmentRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import javax.servlet.http.HttpSession;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/commitments")
@SuppressWarnings("null")
public class CommitmentController {

    @Autowired
    private CommitmentRepository commitmentRepository;

    @GetMapping
    public ResponseEntity<?> getCommitments(HttpSession session) {
        User user = (User) session.getAttribute("user");
        if (user == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(Map.of("error", "Unauthorized access."));
        }

        List<Commitment> commitments = commitmentRepository.findByUser(user);
        List<String> actionIds = new ArrayList<>();
        
        for (Commitment c : commitments) {
            actionIds.add(c.getActionId());
        }
        return ResponseEntity.ok(actionIds);
    }

    @PostMapping
    @Transactional
    public ResponseEntity<?> updateCommitments(@RequestBody List<String> payload, HttpSession session) {
        User user = (User) session.getAttribute("user");
        if (user == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(Map.of("error", "Unauthorized access."));
        }

        try {
            commitmentRepository.deleteByUser(user);
            for (String actionId : payload) {
                Commitment commitment = new Commitment(user, actionId);
                commitmentRepository.save(commitment);
            }
            return ResponseEntity.ok(Map.of("message", "Commitments updated successfully."));
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(Map.of("error", "Failed to sync commitments: " + e.getMessage()));
        }
    }
}
