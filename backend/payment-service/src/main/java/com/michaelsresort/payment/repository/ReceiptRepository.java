package com.michaelsresort.payment.repository;

import com.michaelsresort.payment.model.Receipt;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.Optional;
import java.util.List;

public interface ReceiptRepository extends JpaRepository<Receipt, Long> {
    Optional<Receipt> findByReceiptRef(String receiptRef);
    Optional<Receipt> findByBookingRef(String bookingRef);
    List<Receipt> findAllByOrderByIssuedAtDesc();
}
