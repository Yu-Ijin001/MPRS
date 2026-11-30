package com.michaelsresort.payment.repository;

import com.michaelsresort.payment.model.Payment;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

public interface PaymentRepository extends JpaRepository<Payment, Long> {
    Optional<Payment> findByPaymentRef(String paymentRef);
    List<Payment> findByBookingRef(String bookingRef);
    List<Payment> findAllByOrderByCreatedAtDesc();
    boolean existsByTransactionReferenceIgnoreCaseAndStatusNot(String transactionReference, String status);
}
