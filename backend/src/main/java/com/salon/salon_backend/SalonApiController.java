package com.salon.salon_backend;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.support.GeneratedKeyHolder;
import org.springframework.jdbc.support.KeyHolder;
import org.springframework.web.bind.annotation.*;
import org.springframework.http.ResponseEntity;
import org.springframework.http.HttpStatus;
import java.sql.Statement;
import java.sql.Date;
import java.sql.Time;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.*;

@RestController
@RequestMapping("/api")
@CrossOrigin(origins = "http://localhost:5173")
public class SalonApiController {

    private final JdbcTemplate db;

    public SalonApiController(JdbcTemplate db) {
        this.db = db;
    }

    @GetMapping("/services")
    public List<Map<String, Object>> services() {
        return db.queryForList(
            "SELECT id, service_name AS name, description, price, 60 AS duration, '✦' AS icon FROM services ORDER BY id"
        );
    }

    @GetMapping("/stylists")
    public List<Map<String, Object>> stylists() {
        return db.queryForList(
            "SELECT id, name, specialization, experience, icon FROM stylists ORDER BY id"
        );
    }

    @GetMapping("/appointments")
    public List<Map<String, Object>> appointments() {
        return db.queryForList(
            "SELECT a.id, a.user_id AS userId, a.service_id AS serviceId, " +
            "a.stylist_id AS stylistId, u.full_name AS customerName, " +
            "u.mobile AS phone, s.service_name AS serviceName, " +
            "st.name AS stylistName, a.appointment_date AS appointmentDate, " +
            "TIME_FORMAT(a.appointment_time,'%H:%i') AS appointmentTime, " +
            "a.status, s.price AS amount, a.payment_method AS paymentMethod, " +
            "a.payment_status AS paymentStatus " +
            "FROM appointments a " +
            "JOIN users u ON a.user_id=u.id " +
            "JOIN services s ON a.service_id=s.id " +
            "LEFT JOIN stylists st ON a.stylist_id=st.id " +
            "ORDER BY a.appointment_date DESC,a.appointment_time DESC"
        );
    }

    @PostMapping("/appointments")
    public ResponseEntity<?> createAppointment(@RequestBody Map<String, Object> b) {
        try {
            String customerName = String.valueOf(b.get("customerName")).trim();
            String phone = String.valueOf(b.get("phone")).trim();
            int serviceId = Integer.parseInt(String.valueOf(b.get("serviceId")));
            int stylistId = Integer.parseInt(String.valueOf(b.get("stylistId")));
            LocalDate appointmentDate = LocalDate.parse(String.valueOf(b.get("appointmentDate")));
            LocalTime appointmentTime = LocalTime.parse(String.valueOf(b.get("appointmentTime")));
            String paymentMethod = String.valueOf(b.getOrDefault("paymentMethod", "CASH"));

            if (customerName.isBlank() || phone.isBlank()) {
                return ResponseEntity.badRequest().body(Map.of("message", "Please enter customer name and phone."));
            }

            Integer serviceCount = db.queryForObject(
                "SELECT COUNT(*) FROM services WHERE id=?", Integer.class, serviceId);
            Integer stylistCount = db.queryForObject(
                "SELECT COUNT(*) FROM stylists WHERE id=?", Integer.class, stylistId);

            if (serviceCount == null || serviceCount == 0 || stylistCount == null || stylistCount == 0) {
                return ResponseEntity.badRequest().body(Map.of("message", "Please select a valid service and stylist."));
            }

            List<Integer> existingUsers = db.query(
                "SELECT id FROM users WHERE mobile=? ORDER BY id LIMIT 1",
                (rs, row) -> rs.getInt("id"), phone);

            int userId;
            if (!existingUsers.isEmpty()) {
                userId = existingUsers.get(0);
                db.update("UPDATE users SET full_name=? WHERE id=?", customerName, userId);
            } else {
                String email = phone.replaceAll("[^0-9]", "") + "-" +
                    UUID.randomUUID().toString().substring(0, 8) + "@booking.glowstudio.local";
                String temporaryPassword = UUID.randomUUID().toString();

                KeyHolder userKey = new GeneratedKeyHolder();
                db.update(connection -> {
                    var ps = connection.prepareStatement(
                        "INSERT INTO users(full_name,mobile,email,password) VALUES(?,?,?,?)",
                        Statement.RETURN_GENERATED_KEYS);
                    ps.setString(1, customerName);
                    ps.setString(2, phone);
                    ps.setString(3, email);
                    ps.setString(4, temporaryPassword);
                    return ps;
                }, userKey);
                userId = Objects.requireNonNull(userKey.getKey()).intValue();
            }

            KeyHolder appointmentKey = new GeneratedKeyHolder();
            final int finalUserId = userId;
            db.update(connection -> {
                var ps = connection.prepareStatement(
                    "INSERT INTO appointments(user_id,service_id,stylist_id,appointment_date,appointment_time,status,payment_method,payment_status) VALUES(?,?,?,?,?,'Pending',?,'Pending')",
                    Statement.RETURN_GENERATED_KEYS);
                ps.setInt(1, finalUserId);
                ps.setInt(2, serviceId);
                ps.setInt(3, stylistId);
                ps.setDate(4, Date.valueOf(appointmentDate));
                ps.setTime(5, Time.valueOf(appointmentTime));
                ps.setString(6, paymentMethod);
                return ps;
            }, appointmentKey);

            return ResponseEntity.ok(Map.of(
                "message", "Appointment booked successfully.",
                "id", Objects.requireNonNull(appointmentKey.getKey()).intValue()
            ));

        } catch (Exception e) {
            return ResponseEntity.badRequest().body(
                Map.of("message", "Booking failed: " + e.getMessage()));
        }
    }

    @PutMapping("/appointments/{id}/{action}")
    public ResponseEntity<?> updateAppointment(@PathVariable int id, @PathVariable String action) {
        String sql;
        switch (action) {
            case "check-in":
                sql = "UPDATE appointments SET status='Checked In' WHERE id=?";
                break;
            case "complete":
                sql = "UPDATE appointments SET status='Completed' WHERE id=?";
                break;
            case "cancel":
                sql = "UPDATE appointments SET status='Cancelled' WHERE id=?";
                break;
            case "payment-confirmed":
                sql = "UPDATE appointments SET payment_status='Paid' WHERE id=?";
                break;
            default:
                return ResponseEntity.badRequest().body(Map.of("message", "Unknown appointment action."));
        }

        int changed = db.update(sql, id);
        if (changed == 0) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND)
                .body(Map.of("message", "Appointment not found."));
        }

        return ResponseEntity.ok(Map.of("message", "Appointment updated successfully."));
    }
}
